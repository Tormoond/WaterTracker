import { useCallback, useEffect, useState } from 'react';
import { getDay } from '../api';

// Записи й підсумок одного дня, date — 'YYYY-MM-DD'
export const useDay = date => {
  const [day, setDay] = useState(null);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    try {
      setDay(await getDay(date));
      setError('');
    } catch (problem) {
      setError(problem.message);
    }
  }, [date]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { day, error, reload };
};
