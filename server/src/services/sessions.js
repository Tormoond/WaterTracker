import { createHash, randomBytes } from 'node:crypto';
import { config } from '../config.js';
import { HttpError } from '../http-error.js';
import { Session } from '../models/session.js';
import { User } from '../models/user.js';

const COOKIE = 'wt_session';
const LIFETIME = config.sessionDays * 24 * 60 * 60 * 1000;

const cookieOptions = {
  httpOnly: true, // JavaScript сторінки не бачить токена
  sameSite: 'lax',
  secure: config.isProduction,
  path: '/api',
};

// У базі лежить лише хеш: викраденою базою не можна увійти в акаунти
const hashToken = token => createHash('sha256').update(token).digest('hex');

// Сайт тримає токен у cookie, мобільний застосунок — у заголовку
const readBearer = req => {
  const [scheme, token] = (req.get('Authorization') ?? '').split(' ');
  return scheme === 'Bearer' && token ? token : null;
};
export const isAppRequest = req => readBearer(req) !== null;
export const readToken = req => readBearer(req) ?? req.cookies[COOKIE];

// user — саме той документ, за яким перевіряли пароль
const createSession = async user => {
  const token = randomBytes(32).toString('base64url');
  await Session.create({
    tokenHash: hashToken(token),
    user: user._id,
    expiresAt: new Date(Date.now() + LIFETIME),
  });
  // Поки запит був у дорозі, пароль могли змінити, а акаунт — видалити.
  // Тоді вхід зі старим паролем не має пережити решту сесій
  if (!(await User.exists({ _id: user._id, password: user.password }))) {
    await deleteSession(token);
    throw new HttpError(401, 'Please sign in again');
  }
  return token;
};

export const findSession = async token => {
  if (typeof token !== 'string') return null;
  const session = await Session.findOne({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  }).populate('user');
  return session?.user ? session : null;
};

export const deleteSession = token =>
  typeof token === 'string'
    ? Session.deleteOne({ tokenHash: hashToken(token) })
    : null;

export const deleteAllSessions = userId => Session.deleteMany({ user: userId });

// Застосунок отримує токен у відповіді й зберігає сам, а сайт — у cookie,
// якого не бачить JavaScript
export const openSession = async (res, user, isApp) => {
  const token = await createSession(user);
  if (isApp) return { token };
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge: LIFETIME });
  return {};
};

export const clearSessionCookie = res => res.clearCookie(COOKIE, cookieOptions);
