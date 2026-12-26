import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { HttpError } from '../http-error.js';
import { toPublicUser, User } from '../models/user.js';
import { hashPassword, verifyPassword } from '../services/passwords.js';
import {
  CODE_MINUTES,
  createResetCode,
  deleteResetCode,
  spendResetCode,
} from '../services/reset-codes.js';
import {
  clearSessionCookie,
  createSession,
  deleteAllSessions,
  deleteSession,
  findSession,
  readToken,
  setSessionCookie,
} from '../services/sessions.js';
import { email, password, resetCode, validate } from '../validate.js';

// client: 'app' — токен повертається у відповіді, без cookie
const client = z.enum(['web', 'app']).default('web');
const signUpSchema = z.object({ email, password, client });
const signInSchema = z.object({
  email,
  password: z
    .string('Enter your password')
    .min(1, 'Enter your password')
    .max(200, 'Email or password is incorrect'),
  client,
});
const forgotSchema = z.object({ email });
const resetSchema = z.object({ email, code: resetCode, password, client });

// Для невідомого email перевіряємо пароль проти цього хешу, щоб час відповіді
// не видавав, чи є такий акаунт
const decoyHash = hashPassword('no such user');

export const createAuthRouter = ({ limit, sendMail, isMailReady }) => {
  const router = Router();

  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: () => {
      throw new HttpError(429, 'Too many attempts. Try again in 15 minutes');
    },
  });

  const openSession = async (res, status, user, clientType) => {
    const token = await createSession(user._id);
    const body = { user: toPublicUser(user) };
    if (clientType === 'app') body.token = token;
    else setSessionCookie(res, token);
    res.status(status).json(body);
  };

  router.post('/signup', limiter, async (req, res) => {
    const data = validate(signUpSchema, req.body);
    const isTaken = new HttpError(
      409,
      'This email is already registered',
      'email'
    );
    if (await User.exists({ email: data.email })) throw isTaken;

    let user;
    try {
      user = await User.create({
        email: data.email,
        password: await hashPassword(data.password),
      });
    } catch (error) {
      // Дві реєстрації одночасно: другу зупиняє унікальний індекс
      throw error.code === 11000 ? isTaken : error;
    }
    await openSession(res, 201, user, data.client);
  });

  router.post('/signin', limiter, async (req, res) => {
    const data = validate(signInSchema, req.body);
    const user = await User.findOne({ email: data.email });
    const isCorrect = await verifyPassword(
      data.password,
      user?.password ?? (await decoyHash)
    );
    if (!user || !isCorrect) {
      throw new HttpError(401, 'Email or password is incorrect', 'password');
    }
    await openSession(res, 200, user, data.client);
  });

  const sendResetCode = async address => {
    const user = await User.findOne({ email: address });
    const code = user && (await createResetCode(user._id));
    if (!code) return;
    try {
      await sendMail({
        to: user.email,
        subject: 'Your password reset code',
        text:
          `Your code: ${code}\n\n` +
          `Enter it in Tracker of Water to set a new password. ` +
          `The code works for ${CODE_MINUTES} minutes.\n\n` +
          'If you did not ask for it, ignore this email. ' +
          'Do not share the code with anyone.',
      });
    } catch (error) {
      await deleteResetCode(user._id); // лист не пішов — можна просити знову
      throw error;
    }
  };

  // Відповідь однакова й миттєва для всіх: вона не видає, чи є такий акаунт
  router.post('/forgot', limiter, (req, res) => {
    const data = validate(forgotSchema, req.body);
    if (!isMailReady) {
      throw new HttpError(503, 'Password reset is not available right now');
    }
    sendResetCode(data.email).catch(error =>
      console.error(`Reset email was not sent: ${error.message}`)
    );
    res.status(204).end();
  });

  router.post('/reset', limiter, async (req, res) => {
    const data = validate(resetSchema, req.body);
    const user = await User.findOne({ email: data.email });
    if (!user || !(await spendResetCode(user._id, data.code))) {
      throw new HttpError(400, 'The code is incorrect or has expired', 'code');
    }
    user.password = await hashPassword(data.password);
    await user.save();
    await deleteAllSessions(user._id); // хто знав старий пароль, той виходить
    await openSession(res, 200, user, data.client);
  });

  router.post('/signout', async (req, res) => {
    await deleteSession(readToken(req));
    clearSessionCookie(res);
    res.status(204).end();
  });

  // Хто зараз увійшов. Гість — це не помилка, тому 200 і null
  router.get('/session', async (req, res) => {
    const session = await findSession(readToken(req));
    res.json({ user: session ? toPublicUser(session.user) : null });
  });

  return router;
};
