import Constants from 'expo-constants';
import { Platform } from 'react-native';

// field — назва поля форми, біля якого показати повідомлення
export class ApiError extends Error {
  constructor(message, { field = null, status = 0 } = {}) {
    super(message);
    this.field = field;
    this.status = status; // 0 — до сервера не достукалися
  }
}

// Безкоштовний хостинг після перерви прокидається близько хвилини
const TIMEOUT = process.env.EXPO_PUBLIC_API_URL ? 75000 : 15000;

// Готовий застосунок бере адресу з EXPO_PUBLIC_API_URL (eas.json), а в розробці ходить
// через комп'ютер, з якого його запущено (див. metro.config.js)
const getBaseUrl = () => {
  const url = process.env.EXPO_PUBLIC_API_URL;
  if (url) return url.replace(/\/+$/, '');
  if (Platform.OS === 'web') return '';
  const host = Constants.expoConfig?.hostUri?.split('/')[0];
  if (!host) throw new ApiError('The server address is not set');
  return `http://${host}`;
};

let token = null;
let onSessionExpired = () => {};

export const setToken = value => {
  token = value;
};

export const setSessionExpiredHandler = handler => {
  onSessionExpired = handler;
};

export const request = async (method, path, body) => {
  const url = `${getBaseUrl()}/api${path}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  const usedToken = token;
  let status;
  let text;

  try {
    const response = await fetch(url, {
      method,
      signal: controller.signal,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(usedToken && { Authorization: `Bearer ${usedToken}` }),
      },
      body: body && JSON.stringify(body),
    });
    status = response.status;
    text = await response.text();
  } catch {
    throw new ApiError('No connection to the server');
  } finally {
    clearTimeout(timer);
  }

  if (status === 204) return null;

  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    // якщо сервер лежить, замість JSON може прийти сторінка помилки
  }
  if (status >= 200 && status < 300 && data) return data;

  // Сесію могли завершити на іншому пристрої
  if (status === 401 && usedToken && usedToken === token) onSessionExpired();
  throw new ApiError(
    data?.message ?? 'The server is unavailable. Try again later',
    { field: data?.field, status: status >= 500 ? 0 : status }
  );
};
