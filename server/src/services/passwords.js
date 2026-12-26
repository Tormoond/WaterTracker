import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);
const KEY_LENGTH = 64;
// 32 МБ пам'яті на кожну перевірку: масовий підбір стає дорогим
const OPTIONS = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

const derive = (password, salt) =>
  scryptAsync(password.normalize('NFKC'), salt, KEY_LENGTH, OPTIONS);

export const hashPassword = async password => {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return `${salt.toString('base64')}:${key.toString('base64')}`;
};

export const verifyPassword = async (password, stored) => {
  const [salt, key] = stored
    .split(':')
    .map(part => Buffer.from(part, 'base64'));
  return timingSafeEqual(await derive(password, salt), key);
};
