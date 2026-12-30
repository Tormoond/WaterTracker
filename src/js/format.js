const LOCALE = 'en-US';
const pad = number => String(number).padStart(2, '0');

// Місцева дата, а не UTC: інакше опівночі записи потрапляли б не в той день
export const getDateKey = (date = new Date()) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const getTimeValue = (date = new Date()) =>
  `${pad(date.getHours())}:${pad(date.getMinutes())}`;

// 1500 -> "1.5 L"; digits — скільки знаків після коми лишати
export const formatLiters = (ml, digits = 2) =>
  `${Number((ml / 1000).toFixed(digits))} L`;

// "14:05" -> "2:05 PM"
export const formatTime = time => {
  const [hours, minutes] = time.split(':').map(Number);
  return `${hours % 12 || 12}:${pad(minutes)} ${hours < 12 ? 'AM' : 'PM'}`;
};

export const formatMonthName = date =>
  date.toLocaleString(LOCALE, { month: 'long' });

// Date -> "Saturday, 5 December"
export const formatToday = (date = new Date()) =>
  `${date.toLocaleString(LOCALE, { weekday: 'long' })}, ${date.getDate()} ${formatMonthName(date)}`;

// "2026-12-05" -> "5 December, 2026"
export const formatDate = key => {
  const [year, month, day] = key.split('-').map(Number);
  return `${day} ${formatMonthName(new Date(year, month - 1, day))}, ${year}`;
};

// "1,8" і "1.8" -> 1.8; усе інше -> NaN
export const parseDecimal = value => {
  const text = value.trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(text) ? Number(text) : NaN;
};

// Посудина на таку кількість води — назва значка
export const getVessel = amount => {
  if (amount <= 200) return 'icon-glass-small';
  return amount < 500 ? 'icon-glass' : 'icon-bottle';
};
