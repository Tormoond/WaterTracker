import { ApiError } from './api-error';
import { createSalt, hashPassword } from './password-hash';
import { getDateKey } from '../format';

const DB_KEY = 'wt-db';
const SESSION_KEY = 'wt-session';
const DEFAULT_NORMA = 1500;

/*
  users:   { [id]: { id, email, name, gender, avatar, norma, salt, password } }
  entries: { [userId]: [{ id, date: 'YYYY-MM-DD', time: 'HH:MM', amount }] }
  normas:  { [userId]: { 'YYYY-MM-DD': ml } } — норма, що діяла того дня
*/
const readDb = () => {
  try {
    const db = JSON.parse(localStorage.getItem(DB_KEY));
    if (db?.users && db.entries && db.normas) return db;
  } catch {
    // пошкоджені дані — починаємо з порожньої бази
  }
  return { users: {}, entries: {}, normas: {} };
};

const writeDb = db => {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    throw new ApiError('The browser storage is full or unavailable');
  }
};

const normalizeEmail = email => email.trim().toLowerCase();

const findByEmail = (db, email) =>
  Object.values(db.users).find(user => user.email === normalizeEmail(email));

const toPublicUser = ({ id, email, name, gender, avatar, norma }) => ({
  id,
  email,
  name: name || email.split('@')[0],
  gender,
  avatar,
  norma,
});

const openSession = () => {
  const db = readDb();
  const user = db.users[localStorage.getItem(SESSION_KEY)];
  if (!user) {
    const error = new ApiError('Please sign in again');
    error.isSessionExpired = true;
    throw error;
  }
  db.entries[user.id] ??= [];
  db.normas[user.id] ??= {};
  return { db, user, entries: db.entries[user.id], normas: db.normas[user.id] };
};

const summarize = (entries, norma) => {
  const total = entries.reduce((sum, { amount }) => sum + amount, 0);
  return {
    norma,
    total,
    percent: Math.min(100, Math.floor((total / norma) * 100)),
    servings: entries.length,
  };
};

// --- Користувач ---

export const signUp = async ({ email, password }) => {
  if (findByEmail(readDb(), email)) {
    throw new ApiError('This email is already registered', 'email');
  }
  const salt = createSalt();
  const hash = await hashPassword(password, salt);
  const db = readDb();
  const id = createSalt();
  db.users[id] = {
    id,
    email: normalizeEmail(email),
    name: '',
    gender: 'woman',
    avatar: null,
    norma: DEFAULT_NORMA,
    salt,
    password: hash,
  };
  writeDb(db);
  localStorage.setItem(SESSION_KEY, id);
  return toPublicUser(db.users[id]);
};

export const signIn = async ({ email, password }) => {
  const user = findByEmail(readDb(), email);
  if (!user || (await hashPassword(password, user.salt)) !== user.password) {
    throw new ApiError('Email or password is incorrect', 'password');
  }
  localStorage.setItem(SESSION_KEY, user.id);
  return toPublicUser(user);
};

export const signOut = async () => {
  localStorage.removeItem(SESSION_KEY);
};

// Без сервера немає кому надіслати лист
export const requestReset = async () => {
  throw new ApiError('Password reset does not work in the demo');
};

export const resetPassword = requestReset;

export const getCurrentUser = async () => {
  try {
    return toPublicUser(openSession().user);
  } catch {
    return null;
  }
};

// Можна передати лише ті поля, що змінилися
export const updateUser = async ({ oldPassword, newPassword, ...profile }) => {
  const current = openSession().user;
  let credentials = {};
  const isNewEmail =
    profile.email && normalizeEmail(profile.email) !== current.email;

  if (newPassword || isNewEmail) {
    const hash = await hashPassword(oldPassword ?? '', current.salt);
    if (hash !== current.password) {
      throw new ApiError('The current password is incorrect', 'oldPassword');
    }
  }
  if (newPassword) {
    const salt = createSalt();
    credentials = { salt, password: await hashPassword(newPassword, salt) };
  }

  const { db, user } = openSession();
  const {
    name = user.name,
    email = user.email,
    gender = user.gender,
    avatar = user.avatar,
  } = profile;
  const sameEmail = findByEmail(db, email);
  if (sameEmail && sameEmail.id !== user.id) {
    throw new ApiError('This email is already registered', 'email');
  }
  Object.assign(user, credentials, {
    name: name.trim(),
    email: normalizeEmail(email),
    gender,
    avatar,
  });
  writeDb(db);
  return toPublicUser(user);
};

export const updateNorma = async norma => {
  const { db, user, normas } = openSession();
  user.norma = norma;
  // минулі дні лишаються зі своєю нормою, змінюється лише сьогодні
  normas[getDateKey()] = norma;
  writeDb(db);
  return toPublicUser(user);
};

// Назавжди: акаунт разом з усіма записами
export const deleteAccount = async password => {
  const current = openSession().user;
  if ((await hashPassword(password, current.salt)) !== current.password) {
    throw new ApiError('The password is incorrect', 'password');
  }
  const { db, user } = openSession();
  [db.users, db.entries, db.normas].forEach(table => delete table[user.id]);
  writeDb(db);
  localStorage.removeItem(SESSION_KEY);
};

// --- Вода ---

export const getDay = async (date = getDateKey()) => {
  const { user, entries, normas } = openSession();
  const items = entries
    .filter(entry => entry.date === date)
    .sort((a, b) => a.time.localeCompare(b.time));
  return {
    date,
    entries: items,
    ...summarize(items, normas[date] ?? user.norma),
  };
};

export const addEntry = async ({ amount, time, date = getDateKey() }) => {
  const { db, user, entries, normas } = openSession();
  const entry = { id: createSalt(), date, time, amount };
  entries.push(entry);
  normas[date] ??= user.norma; // минулий день лишається зі своєю нормою
  writeDb(db);
  return entry;
};

export const updateEntry = async (id, { amount, time }) => {
  const { db, entries } = openSession();
  const entry = entries.find(item => item.id === id);
  if (!entry) throw new ApiError('This entry no longer exists');
  Object.assign(entry, { amount, time });
  writeDb(db);
  return entry;
};

export const deleteEntry = async id => {
  const { db, user, entries } = openSession();
  db.entries[user.id] = entries.filter(item => item.id !== id);
  writeDb(db);
};

// month: 0–11, як у Date. Повертає всі дні місяця
export const getMonth = async (year, month) => {
  const { user, entries, normas } = openSession();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: daysInMonth }, (_, index) => {
    const date = getDateKey(new Date(year, month, index + 1));
    const items = entries.filter(entry => entry.date === date);
    return {
      date,
      day: index + 1,
      ...summarize(items, normas[date] ?? user.norma),
    };
  });
};
