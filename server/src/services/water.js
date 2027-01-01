import { HttpError } from '../http-error.js';
import { DayNorma } from '../models/day-norma.js';
import { Entry, toPublicEntry } from '../models/entry.js';

const MAX_ENTRIES = 100; // за один день: більше додає хіба що програма

const summarize = (entries, norma) => {
  const total = entries.reduce((sum, { amount }) => sum + amount, 0);
  return {
    norma,
    total,
    percent: Math.min(100, Math.floor((total / norma) * 100)),
    servings: entries.length,
  };
};

export const rejectFullDay = async (user, date) => {
  const count = await Entry.countDocuments({ user: user._id, date });
  if (count < MAX_ENTRIES) return;
  throw new HttpError(400, `One day can have up to ${MAX_ENTRIES} records`);
};

// Перший запис дня закріплює за ним норму. Якщо вона вже є, не чіпаємо:
// записи можна додавати й у минулі дні, а тоді норма була інша
export const keepDayNorma = (user, date) =>
  DayNorma.updateOne(
    { user: user._id, date },
    { $setOnInsert: { norma: user.norma } },
    { upsert: true }
  );

export const saveDayNorma = (user, date) =>
  DayNorma.updateOne(
    { user: user._id, date },
    { $set: { norma: user.norma } },
    { upsert: true }
  );

export const getDay = async (user, date) => {
  const [entries, saved] = await Promise.all([
    Entry.find({ user: user._id, date }).sort({ time: 1, _id: 1 }).lean(),
    DayNorma.findOne({ user: user._id, date }).lean(),
  ]);
  return {
    date,
    entries: entries.map(toPublicEntry),
    ...summarize(entries, saved?.norma ?? user.norma),
  };
};

// month: 'YYYY-MM'. Повертає всі дні місяця, навіть порожні
export const getMonth = async (user, month) => {
  const [year, number] = month.split('-').map(Number);
  const filter = {
    user: user._id,
    date: { $gte: `${month}-01`, $lte: `${month}-31` },
  };
  const [entries, saved] = await Promise.all([
    Entry.find(filter).select('date amount').lean(),
    DayNorma.find(filter).lean(),
  ]);
  const normas = new Map(saved.map(({ date, norma }) => [date, norma]));
  const byDate = Map.groupBy(entries, ({ date }) => date);

  const daysInMonth = new Date(Date.UTC(year, number, 0)).getUTCDate();
  return Array.from({ length: daysInMonth }, (_, index) => {
    const date = `${month}-${String(index + 1).padStart(2, '0')}`;
    return {
      date,
      day: index + 1,
      ...summarize(byDate.get(date) ?? [], normas.get(date) ?? user.norma),
    };
  });
};
