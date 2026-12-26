import { createHash, randomBytes } from 'node:crypto';
import { config } from '../config.js';
import { Session } from '../models/session.js';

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
export const readToken = req => {
  const [scheme, token] = (req.get('Authorization') ?? '').split(' ');
  if (scheme === 'Bearer' && token) return token;
  return req.cookies[COOKIE];
};

export const createSession = async userId => {
  const token = randomBytes(32).toString('base64url');
  await Session.create({
    tokenHash: hashToken(token),
    user: userId,
    expiresAt: new Date(Date.now() + LIFETIME),
  });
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

export const deleteOtherSessions = (userId, currentId) =>
  Session.deleteMany({ user: userId, _id: { $ne: currentId } });

export const deleteAllSessions = userId => Session.deleteMany({ user: userId });

export const setSessionCookie = (res, token) =>
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge: LIFETIME });

export const clearSessionCookie = res => res.clearCookie(COOKIE, cookieOptions);
