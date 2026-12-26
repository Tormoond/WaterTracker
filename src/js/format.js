const LOCALE = 'en-US';
const pad = number => String(number).padStart(2, '0');

// Місцева дата, а не UTC: інакше опівночі записи потрапляли б не в той день
export const getDateKey = (date = new Date()) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const getTimeValue = (date = new Date()) =>
  `${pad(date.getHours())}:${pad(date.getMinutes())}`;

// 1500 -> "1.5 L"
export const formatLiters = ml => `${Number((ml / 1000).toFixed(2))} L`;

// "14:05" -> "2:05 PM"
export const formatTime = time => {
  const [hours, minutes] = time.split(':').map(Number);
  return `${hours % 12 || 12}:${pad(minutes)} ${hours < 12 ? 'AM' : 'PM'}`;
};

export const formatMonthName = date =>
  date.toLocaleString(LOCALE, { month: 'long' });

// "1,8" і "1.8" -> 1.8; усе інше -> NaN
export const parseDecimal = value => {
  const text = value.trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(text) ? Number(text) : NaN;
};
