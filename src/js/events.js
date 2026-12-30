// Модулі не викликають один одного напряму, а повідомляють про зміни
export const WATER_CHANGED = 'wt:water-changed';
// Воду вже видно, але сервер її ще зберігає; detail — мл
export const WATER_EXPECTED = 'wt:water-expected';
export const TAB_CHANGED = 'wt:tab-changed';
export const USER_CHANGED = 'wt:user-changed';
export const SESSION_EXPIRED = 'wt:session-expired';

export const emit = (name, detail) =>
  document.dispatchEvent(new CustomEvent(name, { detail }));

export const on = (name, handler) =>
  document.addEventListener(name, event => handler(event.detail));
