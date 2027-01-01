import { useCallback, useState } from 'react';
import { getMonth } from '../api';
import { getMonthKey, getMonthStart } from './format';
import { useReload } from './use-reload';

// Дні місяця, про які ще немає даних: percent — null
const getEmptyDays = month => {
  const key = getMonthKey(month);
  const count = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0
  ).getDate();
  return Array.from({ length: count }, (_, index) => ({
    date: `${key}-${String(index + 1).padStart(2, '0')}`,
    day: index + 1,
    percent: null,
  }));
};

export const useMonth = () => {
  const [month, setMonth] = useState(() => getMonthStart());
  const load = useCallback(() => getMonth(getMonthKey(month)), [month]);
  const { data, error, reload } = useReload(load);

  // Поки новий місяць завантажується, у data ще дні попереднього
  const isLoaded = Boolean(data?.days[0]?.date.startsWith(getMonthKey(month)));

  return {
    month,
    setMonth,
    days: isLoaded ? data.days : getEmptyDays(month),
    isLoaded,
    error,
    reload,
  };
};
