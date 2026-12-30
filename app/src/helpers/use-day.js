import { useCallback } from 'react';
import { getDay } from '../api';
import { useReload } from './use-reload';

const getPercent = (total, norma) =>
  Math.min(100, Math.floor((total / norma) * 100));

const summarize = (day, entries) => {
  const total = entries.reduce((sum, { amount }) => sum + amount, 0);
  return {
    ...day,
    entries,
    total,
    percent: getPercent(total, day.norma),
    servings: entries.length,
  };
};

// Записи й підсумок дня. date — 'YYYY-MM-DD', без нього — сьогодні.
// showEntry(entry) показує новий запис, доки сервер його зберігає
export const useDay = date => {
  const load = useCallback(() => getDay(date), [date]);
  const { data: day, error, reload, change } = useReload(load);

  const showEntry = useCallback(
    entry =>
      change(current =>
        summarize(
          current,
          [...current.entries, entry].sort((a, b) =>
            a.time.localeCompare(b.time)
          )
        )
      ),
    [change]
  );

  return { day, error, reload, showEntry };
};
