import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { HttpError } from '../http-error.js';

const MINUTE = 60 * 1000;

// Скільки разів і за скільки хвилин. Тести підставляють свої числа
export const LIMITS = {
  api: 300, // усі запити з однієї адреси за хвилину
  auth: 20, // вхід, реєстрація, скидання з однієї адреси за 15 хвилин
  account: 30, // невдалі входи в один акаунт з усіх адрес за годину
  password: 10, // перевірки пароля того, хто вже увійшов, за 15 хвилин
  write: 200, // нові записи й норми одного користувача за годину
};

const byAddress = req => ipKeyGenerator(req.ip);
const byUser = req => String(req.user._id);
const bySession = req => String(req.sessionId);
const byEmail = req =>
  String(req.body?.email).slice(0, 254).trim().toLowerCase();

const limit = (max, minutes, message, options) =>
  rateLimit({
    windowMs: minutes * MINUTE,
    limit: max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: () => {
      throw new HttpError(429, message);
    },
    ...options,
  });

export const createLimiters = max => ({
  api: limit(max.api, 1, 'Too many requests. Try again in a minute', {
    keyGenerator: byAddress,
  }),
  auth: limit(max.auth, 15, 'Too many attempts. Try again in 15 minutes', {
    keyGenerator: byAddress,
  }),
  // Підбір пароля з багатьох адрес одразу. Для неіснуючої пошти відповідь така
  // сама, тож ліміт не видає, чи є акаунт
  account: limit(max.account, 60, 'Too many attempts. Try again in an hour', {
    keyGenerator: byEmail,
    skipSuccessfulRequests: true,
  }),
  // Викрадений вхід не має давати змоги підібрати пароль. Рахуємо запити, де
  // пароль справді перевіряли (req.isGuess), навіть вдалі: кожна перевірка
  // дорога. Рахунок окремий для кожного входу, тож нападник не завадить
  // власнику змінити пароль з іншого
  password: limit(
    max.password,
    15,
    'Too many attempts. Try again in 15 minutes',
    {
      keyGenerator: bySession,
      skipSuccessfulRequests: true,
      requestWasSuccessful: req => !req.isGuess,
    }
  ),
  write: limit(max.write, 60, 'Too many records. Try again in an hour', {
    keyGenerator: byUser,
  }),
});
