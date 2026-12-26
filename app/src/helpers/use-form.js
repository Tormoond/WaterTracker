import { useCallback, useState } from 'react';
import { ApiError } from '../api';

// errors.form — загальна помилка, решта ключів — назви полів
export const useForm = () => {
  const [errors, setErrors] = useState({});
  const [isBusy, setIsBusy] = useState(false);

  const clearError = useCallback(
    field => setErrors(current => ({ ...current, [field]: '', form: '' })),
    []
  );

  // checks: { назваПоля: 'текст помилки' або '' }
  const submit = async (checks, action) => {
    if (isBusy) return;
    setErrors(checks);
    if (Object.values(checks).some(Boolean)) return;

    setIsBusy(true);
    try {
      await action();
    } catch (error) {
      const isExpected = error instanceof ApiError;
      if (!isExpected) console.error(error);
      const text = isExpected ? error.message : 'Something went wrong';
      setErrors({ [error.field ?? 'form']: text });
    } finally {
      setIsBusy(false);
    }
  };

  return { errors, isBusy, clearError, submit };
};
