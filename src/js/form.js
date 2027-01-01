import { notifyError } from './notification';

// Ті самі правила, що й на сервері (server/src/validate.js)
const EMAIL_PATTERN =
  /^[\w.!#$%&'*+/=?^`{|}~-]+@(?:[a-z\d]+(?:-+[a-z\d]+)*\.)+[a-z\d-]{2,}$/i;
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 64;

export const setError = (formRef, field, message = '') => {
  const errorRef = formRef.querySelector(`[data-error-for="${field}"]`);
  if (errorRef) errorRef.textContent = message;
  const inputRef = formRef.elements[field];
  if (inputRef instanceof HTMLInputElement) {
    if (message) inputRef.setAttribute('aria-invalid', 'true');
    else inputRef.removeAttribute('aria-invalid');
  }
};

export const clearErrors = formRef => {
  formRef
    .querySelectorAll('[data-error-for]')
    .forEach(({ dataset }) => setError(formRef, dataset.errorFor));
};

export const validateEmail = value =>
  EMAIL_PATTERN.test(value.trim()) ? '' : 'Enter a valid email';

export const validatePassword = value =>
  value.length >= PASSWORD_MIN && value.length <= PASSWORD_MAX
    ? ''
    : `Password must be ${PASSWORD_MIN}–${PASSWORD_MAX} characters long`;

export const validateCode = value =>
  /^\d{6}$/.test(value.trim()) ? '' : 'Enter the 6-digit code';

// Поки триває дія, кнопка заблокована й показує кільце: другий дотик не спрацює
export const whileBusy = async (buttonRef, action) => {
  buttonRef.disabled = true;
  buttonRef.setAttribute('aria-busy', 'true');
  try {
    await action();
  } finally {
    buttonRef.disabled = false;
    buttonRef.removeAttribute('aria-busy');
  }
};

// validate: () => ({ назваПоля: 'текст помилки' або '' })
export const handleSubmit = (formRef, { validate, submit }) => {
  const buttonRef = formRef.querySelector('[type="submit"]');

  formRef.addEventListener('input', ({ target }) => {
    if (target.name) setError(formRef, target.name);
  });

  formRef.addEventListener('submit', async event => {
    event.preventDefault();
    if (buttonRef.disabled) return;
    clearErrors(formRef);

    const errors = Object.entries(validate()).filter(([, text]) => text);
    errors.forEach(([field, text]) => setError(formRef, field, text));
    if (errors.length) {
      formRef.elements[errors[0][0]]?.focus?.();
      return;
    }

    try {
      await whileBusy(buttonRef, submit);
    } catch (error) {
      if (error.field) setError(formRef, error.field, error.message);
      else notifyError(error);
    }
  });
};
