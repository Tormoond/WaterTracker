// Лише для перегляду застосунку в браузері під час розробки (npm run web)
export const readItem = async key => localStorage.getItem(key);
export const saveItem = async (key, value) => localStorage.setItem(key, value);
export const removeItem = async key => localStorage.removeItem(key);
