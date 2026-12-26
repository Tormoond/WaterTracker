import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { getDay, getMonth } from '../api';
import { getMonthKey, getMonthStart } from './format';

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

export const useWater = () => {
  const [month, setMonth] = useState(() => getMonthStart());
  const [day, setDay] = useState(null);
  const [days, setDays] = useState([]);
  const [error, setError] = useState('');
  const lastRequest = useRef(0);
  const isLoading = useRef(false);

  const reload = useCallback(async () => {
    const id = (lastRequest.current += 1);
    isLoading.current = true;
    try {
      const [newDay, newMonth] = await Promise.all([
        getDay(),
        getMonth(getMonthKey(month)),
      ]);
      if (id !== lastRequest.current) return; // уже є свіжіший запит
      setDay(newDay);
      setDays(newMonth.days);
      setError('');
    } catch (problem) {
      if (id === lastRequest.current) setError(problem.message);
    } finally {
      if (id === lastRequest.current) isLoading.current = false;
    }
  }, [month]);

  // На початку й після зміни місяця
  useEffect(() => {
    reload();
  }, [reload]);

  // Повернулися з екрана іншого дня. Самого цього не досить: одразу після
  // входу Expo Router не повідомляє, що екран у фокусі
  useFocusEffect(
    useCallback(() => {
      if (!isLoading.current) reload();
    }, [reload])
  );

  // Повернулися в застосунок: міг настати новий день або додалися записи з сайту
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') reload();
    });
    return () => subscription.remove();
  }, [reload]);

  // Поки новий місяць завантажується, у days ще дні попереднього
  const isMonthLoaded = days[0]?.date.startsWith(getMonthKey(month));

  return {
    month,
    setMonth,
    day,
    days: isMonthLoaded ? days : getEmptyDays(month),
    error,
    reload,
  };
};
