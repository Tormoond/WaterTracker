import { Router } from 'express';
import { z } from 'zod';
import { HttpError } from '../http-error.js';
import { authenticate } from '../middlewares/authenticate.js';
import { toPublicUser, User } from '../models/user.js';
import { confirmAccount, deleteAccount } from '../services/account.js';
import { hashPassword, verifyPassword } from '../services/passwords.js';
import { deleteResetCode } from '../services/reset-codes.js';
import {
  clearSessionCookie,
  deleteAllSessions,
  isAppRequest,
  openSession,
} from '../services/sessions.js';
import { saveDayNorma } from '../services/water.js';
import {
  date,
  email,
  norma,
  password,
  rejectWeakPassword,
  validate,
} from '../validate.js';

const PHOTO_ERROR = 'This file is not an image we can open';

// Можна надіслати лише ті поля, що змінилися
const profileSchema = z
  .object({
    name: z
      .string('Enter your name')
      .trim()
      .min(1, 'Enter your name')
      .max(32, 'The name is too long'),
    email,
    gender: z.enum(['woman', 'man'], 'Choose your gender identity'),
    // Аватар потрапляє в CSS сторінки, тож пропускаємо лише чистий base64
    avatar: z
      .string(PHOTO_ERROR)
      .max(100000, 'The photo is too large')
      .regex(
        /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/,
        PHOTO_ERROR
      )
      .nullable(),
    oldPassword: z.string().max(200),
    newPassword: password,
  })
  .partial();

const normaSchema = z.object({ norma, date });
const deleteSchema = z.object({
  password: z
    .string('Enter your password')
    .min(1, 'Enter your password')
    .max(200, 'The password is incorrect'),
});

export const createUserRouter = ({ limiters, notices }) => {
  const router = Router();
  router.use(authenticate);

  router.patch('/', limiters.password, async (req, res) => {
    const { user } = req;
    const { oldPassword, newPassword, ...profile } = validate(
      profileSchema,
      req.body
    );
    const isNewPassword = newPassword !== undefined;
    const isNewEmail =
      profile.email !== undefined && profile.email !== user.email;

    const isSensitive = isNewPassword || isNewEmail;
    const changes = { ...profile };

    // На пошту надходить код для скидання пароля. Тож хто змінив пошту, той
    // забрав акаунт: самого входу для цього не досить, потрібен пароль
    if (isSensitive) {
      if (!oldPassword) {
        throw new HttpError(400, 'Enter your current password', 'oldPassword');
      }
      req.isGuess = true;
      if (!(await verifyPassword(oldPassword, user.password))) {
        throw new HttpError(
          400,
          'The current password is incorrect',
          'oldPassword'
        );
      }
    }
    if (isNewPassword) {
      rejectWeakPassword(
        newPassword,
        profile.email ?? user.email,
        'newPassword'
      );
      changes.password = await hashPassword(newPassword);
    }

    // Пароль перевіряли за документом, прочитаним на початку запиту. Якщо
    // відтоді його скинули, запит зі старим паролем уже нічого не змінить
    const filter = { _id: user._id };
    if (isSensitive) filter.password = user.password;
    let saved;
    try {
      saved = await User.findOneAndUpdate(
        filter,
        { $set: changes },
        { returnDocument: 'after', runValidators: true }
      );
    } catch (error) {
      if (error.code !== 11000) throw error;
      throw new HttpError(409, 'This email is already registered', 'email');
    }
    if (!saved) throw new HttpError(401, 'Please sign in again');

    // Код, надісланий на стару пошту, більше не має працювати
    if (isSensitive) await deleteResetCode(user._id);
    // Новий пароль завершує всі входи, навіть цей: його токен міг хтось
    // скопіювати. Тому тут же відкриваємо новий
    let session = {};
    if (isNewPassword) {
      await deleteAllSessions(user._id);
      session = await openSession(res, saved, isAppRequest(req));
    }
    res.json({ user: toPublicUser(saved), ...session });
    if (isNewEmail) notices.emailChanged(user.email);
    if (isNewPassword) notices.passwordChanged(saved.email);
  });

  router.patch('/norma', limiters.write, async (req, res) => {
    const { user } = req;
    const data = validate(normaSchema, req.body);
    user.norma = data.norma;
    await user.save();
    await saveDayNorma(user, data.date);
    await confirmAccount(user._id);
    res.json({ user: toPublicUser(user) });
  });

  // POST, а не DELETE: у запиті є пароль, а тіло DELETE дорогою може загубитися
  router.post('/delete', limiters.password, async (req, res) => {
    const data = validate(deleteSchema, req.body);
    req.isGuess = true;
    if (!(await verifyPassword(data.password, req.user.password))) {
      throw new HttpError(400, 'The password is incorrect', 'password');
    }
    await deleteAccount(req.user._id);
    clearSessionCookie(res);
    res.status(204).end();
  });

  return router;
};
