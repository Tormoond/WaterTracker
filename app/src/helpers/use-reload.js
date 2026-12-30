import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

// Завантажує дані екрана: на початку, коли змінився load, після повернення
// на екран і в застосунок (міг настати новий день або додалися записи з сайту).
// load — функція з useCallback, що повертає проміс
export const useReload = load => {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const lastRequest = useRef(0);
  const isLoading = useRef(false);

  const reload = useCallback(async () => {
    const id = (lastRequest.current += 1);
    isLoading.current = true;
    try {
      const answer = await load();
      if (id !== lastRequest.current) return; // уже є свіжіший запит
      setData(answer);
      setError('');
    } catch (problem) {
      if (id === lastRequest.current) setError(problem.message);
    } finally {
      if (id === lastRequest.current) isLoading.current = false;
    }
  }, [load]);

  useEffect(() => {
    reload();
  }, [reload]);

  // Самого фокуса не досить: одразу після входу Expo Router не повідомляє,
  // що екран у фокусі
  useFocusEffect(
    useCallback(() => {
      if (!isLoading.current) reload();
    }, [reload])
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') reload();
    });
    return () => subscription.remove();
  }, [reload]);

  // change(дані => нові дані) — показати зміну, не чекаючи на сервер.
  // Відповіді, які ще в дорозі, її вже не затруть
  const change = useCallback(update => {
    lastRequest.current += 1;
    isLoading.current = false;
    setData(current => current && update(current));
  }, []);

  return { data, error, reload, change };
};
