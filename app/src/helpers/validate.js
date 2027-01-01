// Ті самі правила, що й на сервері (server/src/validate.js)
const EMAIL_PATTERN =
  /^[\w.!#$%&'*+/=?^`{|}~-]+@(?:[a-z\d]+(?:-+[a-z\d]+)*\.)+[a-z\d-]{2,}$/i;

export const checkEmail = value =>
  EMAIL_PATTERN.test(value.trim()) ? '' : 'Enter a valid email';

export const checkPassword = value =>
  value.length >= 8 && value.length <= 64
    ? ''
    : 'Password must be 8–64 characters long';

export const checkCode = value =>
  /^\d{6}$/.test(value.trim()) ? '' : 'Enter the 6-digit code';

export const checkRepeat = (value, password) =>
  value === password ? '' : 'Passwords do not match';

export const checkTime = value =>
  /^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? '' : 'Enter the time, like 14:05';

// Ціле число; усе інше -> NaN
export const parseWhole = text =>
  /^\d+$/.test(text.trim()) ? Number(text) : NaN;

// "1,8" і "1.8" -> 1.8; усе інше -> NaN
export const parseDecimal = text => {
  const value = text.trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(value) ? Number(value) : NaN;
};

export const checkRange = (value, min, max, kind = 'number') =>
  value >= min && value <= max ? '' : `Enter a ${kind} from ${min} to ${max}`;
