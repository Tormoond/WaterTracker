const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const pad = number => String(number).padStart(2, '0');

// Місцева дата, а не UTC: інакше опівночі записи потрапляли б не в той день
export const getDateKey = (date = new Date()) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const getMonthKey = date => getDateKey(date).slice(0, 7);

export const getMonthStart = (date = new Date(), shift = 0) =>
  new Date(date.getFullYear(), date.getMonth() + shift, 1);

export const getMonthName = date => MONTHS[date.getMonth()];

// "2026-12-05" -> "5 December, 2026"
export const formatDate = key => {
  const [year, month, day] = key.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]}, ${year}`;
};

// Посудина на таку кількість води — назва значка
export const getVessel = amount => {
  if (amount <= 200) return 'glass-small';
  return amount < 500 ? 'glass' : 'bottle';
};

// Date -> "Saturday, 5 December"
export const formatToday = (date = new Date()) =>
  `${WEEKDAYS[date.getDay()]}, ${date.getDate()} ${getMonthName(date)}`;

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

// Двокрапка з'являється сама: "1405" -> "14:05"
export const maskTime = (text, previous) => {
  const digits = text.replace(/\D/g, '').slice(0, 4);
  const isDeleting = text.length < previous.length;
  if (digits.length < 2 || (isDeleting && digits.length === 2)) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
};
