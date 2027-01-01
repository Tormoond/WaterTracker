import { z } from 'zod';
import { HttpError } from './http-error.js';
import { isWeakPassword } from './services/weak-passwords.js';

const DAY = 24 * 60 * 60 * 1000;

// Перевіряє дані за схемою й повертає лише описані в ній поля
export const validate = (schema, data) => {
  const result = schema.safeParse(data ?? {});
  if (result.success) return result.data;
  const [issue] = result.error.issues;
  throw new HttpError(400, issue.message, issue.path[0] ?? null);
};

// Лише для нових паролів: зі старим слабким паролем людина ще може увійти
export const rejectWeakPassword = (value, address, field = 'password') => {
  if (!isWeakPassword(value, address)) return;
  throw new HttpError(
    400,
    'This password is too easy to guess. Choose another one',
    field
  );
};

const isRealDate = value => {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

const EMAIL_ERROR = 'Enter a valid email';
// Лише звичайні знаки: через <, кому чи дужки лист пішов би на чужу адресу.
// Частини правила не перетинаються, тож довгий рядок не зупинить сервер.
// Те саме правило — на сайті (js/form.js) і в застосунку (helpers/validate.js)
const EMAIL_PATTERN =
  /^[\w.!#$%&'*+/=?^`{|}~-]+@(?:[a-z\d]+(?:-+[a-z\d]+)*\.)+[a-z\d-]{2,}$/i;

export const email = z
  .string(EMAIL_ERROR)
  .max(254, { error: EMAIL_ERROR, abort: true }) // довше й не перевіряємо
  .trim()
  .toLowerCase()
  .regex(EMAIL_PATTERN, EMAIL_ERROR);

export const password = z
  .string('Enter your password')
  .min(8, 'Password must be 8–64 characters long')
  .max(64, 'Password must be 8–64 characters long');

export const resetCode = z
  .string('Enter the 6-digit code')
  .trim()
  .regex(/^\d{6}$/, 'Enter the 6-digit code');

// Дату надсилає клієнт: лише він знає, який зараз день у користувача.
// Найраніший часовий пояс випереджає UTC на 14 годин, тож «завтра» можливе
export const date = z
  .string('Invalid date')
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date')
  .refine(isRealDate, 'Invalid date')
  .refine(
    value => new Date(`${value}T00:00:00Z`) <= Date.now() + DAY,
    'This date is in the future'
  );

export const month = z
  .string('Invalid month')
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Invalid month');

export const time = z
  .string('Enter the time')
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Enter the time');

const AMOUNT_ERROR = 'Enter a whole number from 1 to 5000';
export const amount = z
  .int(AMOUNT_ERROR)
  .min(1, AMOUNT_ERROR)
  .max(5000, AMOUNT_ERROR);

const NORMA_ERROR = 'Enter a number from 0.1 to 15';
export const norma = z
  .int(NORMA_ERROR)
  .min(100, NORMA_ERROR)
  .max(15000, NORMA_ERROR);
