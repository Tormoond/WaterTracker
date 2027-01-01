import { randomInt } from 'node:crypto';
import { ResetCode } from '../models/reset-code.js';
import { hashPassword, verifyPassword } from './passwords.js';

const MINUTE = 60 * 1000;
export const CODE_MINUTES = 15;
// Шість цифр можна підібрати, тому і листів, і спроб мало
const MAX_ATTEMPTS = 5;
const MAX_SENT = 5;

const minutesAgo = minutes => new Date(Date.now() - minutes * MINUTE);

// Новий код або null, якщо листів уже забагато: не частіше разу на хвилину
// й не більше п'яти поспіль
export const createResetCode = async userId => {
  const code = String(randomInt(1_000_000)).padStart(6, '0');
  const codeHash = await hashPassword(code);
  try {
    await ResetCode.updateOne(
      {
        user: userId,
        sentAt: { $lte: minutesAgo(1) },
        sentCount: { $lt: MAX_SENT },
      },
      {
        $set: { codeHash, sentAt: new Date(), attempts: 0 },
        $inc: { sentCount: 1 },
      },
      { upsert: true }
    );
  } catch (error) {
    // Запис є, але умови не виконано: другий створити не дає унікальний індекс
    if (error.code === 11000) return null;
    throw error;
  }
  return code;
};

// Перевіряє код і одразу гасить його: вдруге він не спрацює.
// userId може бути null: для невідомої пошти відповідь триває стільки ж
export const spendResetCode = async (userId, code) => {
  // Спробу рахуємо до перевірки, щоб запити водночас не обійшли обмеження
  const saved = await ResetCode.findOneAndUpdate(
    {
      user: userId,
      sentAt: { $gt: minutesAgo(CODE_MINUTES) },
      attempts: { $lt: MAX_ATTEMPTS },
    },
    { $inc: { attempts: 1 } }
  );
  if (!(await verifyPassword(code, saved?.codeHash))) return false;
  const { deletedCount } = await ResetCode.deleteOne({
    _id: saved._id,
    codeHash: saved.codeHash,
  });
  return deletedCount === 1;
};

export const deleteResetCode = userId => ResetCode.deleteOne({ user: userId });
