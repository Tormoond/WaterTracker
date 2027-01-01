import { getMonth } from './api';
import { openDayModal } from './day-modal-handler';
import { on, WATER_CHANGED } from './events';
import {
  formatDate,
  formatLiters,
  formatMonthName,
  getDateKey,
} from './format';
import { notifyError } from './notification';

const monthRef = document.querySelector('.js-month');

const getFirstDay = (date, shift = 0) =>
  new Date(date.getFullYear(), date.getMonth() + shift, 1);

// Дні, про які ще немає даних: percent — null
const getEmptyDays = month => {
  const count = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0
  ).getDate();
  return Array.from({ length: count }, (_, index) => ({
    date: getDateKey(
      new Date(month.getFullYear(), month.getMonth(), index + 1)
    ),
    day: index + 1,
    percent: null,
  }));
};

if (monthRef) {
  const find = name => monthRef.querySelector(name);
  const listRef = find('.js-month-list');
  const labelRef = find('.js-month-label');
  const nextRef = find('.js-month-next');
  const editRef = find('.js-info-edit');

  let shownMonth = getFirstDay(new Date());
  let shownDays = [];
  let activeDate = getDateKey();
  let lastRender = 0;

  const renderInfo = () => {
    const day = shownDays.find(({ date }) => date === activeDate);
    const isShown = Boolean(day) && day.percent !== null;
    find('.js-info-date').hidden = !isShown;
    editRef.hidden = !isShown;
    find('.js-info-percent').textContent = isShown ? `${day.percent}%` : '';
    if (!isShown) {
      find('.js-info-text').textContent =
        'Choose a day to see and edit its water';
      return;
    }
    find('.js-info-date').textContent =
      day.date === getDateKey() ? 'Today' : formatDate(day.date);
    find('.js-info-text').textContent =
      `${formatLiters(day.total)} of ${formatLiters(day.norma)}, servings: ${day.servings}`;
  };

  const renderStats = () => {
    const isLoaded = shownDays[0].percent !== null;
    const total = shownDays.reduce((sum, day) => sum + day.total, 0);
    const drunk = shownDays.filter(({ servings }) => servings > 0).length;
    const done = shownDays.filter(({ percent }) => percent === 100).length;
    const setStat = (name, text) => {
      find(name).textContent = isLoaded ? text : '–';
    };
    setStat('.js-stat-done', `${done} ${done === 1 ? 'day' : 'days'}`);
    setStat('.js-stat-average', formatLiters(drunk ? total / drunk : 0, 1));
    setStat('.js-stat-total', formatLiters(total, 1));
  };

  const markActive = () => {
    listRef.querySelectorAll('.month-day').forEach(ref => {
      ref.setAttribute('aria-pressed', String(ref.dataset.date === activeDate));
    });
    renderInfo();
  };

  const createDay = ({ date, day, percent }) => {
    const today = getDateKey();
    const isFuture = date > today;
    const isLoaded = percent !== null;

    const numberRef = document.createElement('span');
    numberRef.className = 'ring';
    numberRef.classList.toggle('is-done', percent === 100);
    numberRef.style.setProperty('--percent', `${percent ?? 0}%`);
    numberRef.textContent = day;

    const dayRef = document.createElement('button');
    dayRef.type = 'button';
    dayRef.className = 'month-day';
    dayRef.dataset.date = date;
    dayRef.classList.toggle('is-today', date === today);
    dayRef.classList.toggle('is-future', isFuture);
    dayRef.disabled = isFuture || !isLoaded;
    dayRef.setAttribute(
      'aria-label',
      `${day} ${formatMonthName(shownMonth)}${isLoaded ? `, ${percent}%` : ''}`
    );
    dayRef.addEventListener('click', () => {
      activeDate = date;
      markActive();
    });
    dayRef.append(numberRef);

    const itemRef = document.createElement('li');
    // тиждень починається з понеділка
    if (day === 1) {
      itemRef.style.gridColumnStart = ((shownMonth.getDay() + 6) % 7) + 1;
    }
    itemRef.append(dayRef);
    return itemRef;
  };

  const renderDays = days => {
    // після оновлення лишаємо фокус на тому самому дні
    const { date } = document.activeElement?.dataset ?? {};
    shownDays = days;
    listRef.replaceChildren(...days.map(createDay));
    if (date) listRef.querySelector(`[data-date="${date}"]`)?.focus();
    markActive();
    renderStats();
  };

  const render = async () => {
    const id = (lastRender += 1);
    const days = await getMonth(
      shownMonth.getFullYear(),
      shownMonth.getMonth()
    );
    if (id === lastRender) renderDays(days); // не перегорнули далі
  };
  const update = () => render().catch(notifyError);

  // Назва й сітка місяця з'являються одразу, відсотки — після відповіді сервера
  const showMonth = month => {
    shownMonth = month;
    labelRef.textContent = `${formatMonthName(month)} ${month.getFullYear()}`;
    nextRef.disabled = getFirstDay(new Date()) <= month;
    renderDays(getEmptyDays(month));
    update();
  };

  find('.js-month-prev').addEventListener('click', () =>
    showMonth(getFirstDay(shownMonth, -1))
  );
  nextRef.addEventListener('click', () =>
    showMonth(getFirstDay(shownMonth, 1))
  );
  editRef.addEventListener('click', () => openDayModal(activeDate));

  on(WATER_CHANGED, update);
  showMonth(shownMonth);
}
