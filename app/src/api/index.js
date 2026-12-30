import { getDateKey } from '../helpers/format';
import { request } from './client';

export { ApiError, setSessionExpiredHandler, setToken } from './client';

// client: 'app' — сервер повертає токен у відповіді, а не в cookie
export const signUp = data =>
  request('POST', '/auth/signup', { ...data, client: 'app' });
export const signIn = data =>
  request('POST', '/auth/signin', { ...data, client: 'app' });
export const signOut = () => request('POST', '/auth/signout');
export const requestReset = email => request('POST', '/auth/forgot', { email });
export const resetPassword = data =>
  request('POST', '/auth/reset', { ...data, client: 'app' });
export const getSession = () => request('GET', '/auth/session');

export const updateUser = data => request('PATCH', '/user', data);
export const deleteAccount = password =>
  request('POST', '/user/delete', { password });
export const updateNorma = norma =>
  request('PATCH', '/user/norma', { norma, date: getDateKey() });

export const getDay = (date = getDateKey()) =>
  request('GET', `/water/day?date=${date}`);
export const getMonth = month => request('GET', `/water/month?month=${month}`);
export const addEntry = ({ amount, time, date = getDateKey() }) =>
  request('POST', '/water', { amount, time, date });
export const updateEntry = (id, data) => request('PATCH', `/water/${id}`, data);
export const deleteEntry = id => request('DELETE', `/water/${id}`);
