import { emit, SESSION_EXPIRED } from '../events';
import { getDateKey } from '../format';
import { ApiError } from './api-error';

const request = async (method, path, body) => {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body && { 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError('No connection to the server');
  }
  if (response.status === 204) return null;

  // Якщо сервер лежить, проксі може відповісти не JSON
  const data = await response.json().catch(() => null);
  if (response.ok && data) return data;

  const error = new ApiError(
    data?.message ?? 'The server is unavailable. Try again later',
    data?.field
  );
  if (response.status === 401 && !path.startsWith('/auth/')) {
    error.isSessionExpired = true;
    emit(SESSION_EXPIRED);
  }
  throw error;
};

// Кілька модулів питають одне й те саме одночасно — вистачить одного запиту
const pending = new Map();
const get = path => {
  if (!pending.has(path)) {
    const answer = request('GET', path).finally(() => {
      if (pending.get(path) === answer) pending.delete(path);
    });
    pending.set(path, answer);
  }
  return pending.get(path);
};

const send = (method, path, body) => {
  // Після зміни старі відповіді вже не підходять, як і ті, що запитали,
  // доки сервер її зберігав
  pending.clear();
  return request(method, path, body).finally(() => pending.clear());
};

// --- Користувач ---

export const signUp = async ({ email, password }) =>
  (await send('POST', '/auth/signup', { email, password })).user;

export const signIn = async ({ email, password }) =>
  (await send('POST', '/auth/signin', { email, password })).user;

export const signOut = () => send('POST', '/auth/signout');

// Надсилає код на пошту. Відповідь не каже, чи є такий акаунт
export const requestReset = email => send('POST', '/auth/forgot', { email });

// Новий пароль за кодом; одразу й вхід
export const resetPassword = async ({ email, code, password }) =>
  (await send('POST', '/auth/reset', { email, code, password })).user;

export const getCurrentUser = async () => (await get('/auth/session')).user;

export const updateUser = async ({ oldPassword, newPassword, ...profile }) => {
  const passwords = newPassword ? { oldPassword, newPassword } : {};
  return (await send('PATCH', '/user', { ...profile, ...passwords })).user;
};

// Назавжди: акаунт разом з усіма записами
export const deleteAccount = password =>
  send('POST', '/user/delete', { password });

export const updateNorma = async norma =>
  (await send('PATCH', '/user/norma', { norma, date: getDateKey() })).user;

// --- Вода ---

// date: 'YYYY-MM-DD', без нього — сьогодні
export const getDay = (date = getDateKey()) => get(`/water/day?date=${date}`);

export const addEntry = async ({ amount, time, date = getDateKey() }) =>
  (await send('POST', '/water', { amount, time, date })).entry;

export const updateEntry = async (id, { amount, time }) =>
  (await send('PATCH', `/water/${id}`, { amount, time })).entry;

export const deleteEntry = id => send('DELETE', `/water/${id}`);

// month: 0–11, як у Date
export const getMonth = async (year, month) => {
  const key = getDateKey(new Date(year, month, 1)).slice(0, 7);
  return (await get(`/water/month?month=${key}`)).days;
};
