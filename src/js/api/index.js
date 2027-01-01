import * as httpApi from './http-api';
import * as localApi from './local-api';

// Єдине місце, звідки інтерфейс бере дані.
// Звичайна збірка працює із сервером, демо для GitHub Pages
// (npm run build:demo) — з пам'яттю браузера: сервера там немає
const api = import.meta.env.MODE === 'demo' ? localApi : httpApi;

export const {
  signUp,
  signIn,
  signOut,
  requestReset,
  resetPassword,
  getCurrentUser,
  updateUser,
  updateNorma,
  deleteAccount,
  getDay,
  addEntry,
  updateEntry,
  deleteEntry,
  getMonth,
} = api;

export { ApiError } from './api-error';
