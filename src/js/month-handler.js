import { getMonth } from './api';
import { on, WATER_CHANGED } from './events';
import { formatLiters, formatMonthName, getDateKey } from './format';
import { notifyError } from './notification';

const monthRef = document.querySelector('.js-month');

if (monthRef) {
  const listRef = monthRef.querySelector('.js-month-list');
  const labelRef = monthRef.querySelector('.js-month-label');
  const prevRef = monthRef.querySelector('.js-month-prev');
  const nextRef = monthRef.querySelector('.js-month-next');
  const infoRef = monthRef.querySelector('.js-month-info');

  const getFirstDay = (date, shift = 0) =>
    new Date(date.getFullYear(), date.getMonth() + shift, 1);

  let shownMonth = getFirstDay(new Date());
  let activeRef = null;

  const hideInfo = () => {
    infoRef.hidden = true;
    activeRef?.classList.remove('is-active');
    activeRef = null;
  };

  const showInfo = (dayRef, { day, norma, percent, servings }) => {
    hideInfo();
    activeRef = dayRef;
    dayRef.classList.add('is-active');
    const setText = (name, text) => {
      infoRef.querySelector(name).textContent = text;
    };
    setText('.js-info-date', `${day}, ${formatMonthName(shownMonth)}`);
    setText('.js-info-norma', formatLiters(norma));
    setText('.js-info-percent', `${percent}%`);
    setText('.js-info-servings', servings);
    infoRef.hidden = false;

    // Картка стоїть над днем і не виходить за край панелі.
    // На мобільному вона на всю ширину, тож зсув не потрібен
    const month = monthRef.getBoundingClientRect();
    const target = dayRef.getBoundingClientRect();
    infoRef.style.bottom = `${month.bottom - target.top + 4}px`;
    infoRef.style.left = '';
    if (infoRef.offsetWidth < month.width) {
      const center = target.left + target.width / 2 - month.left;
      const max = month.width - infoRef.offsetWidth;
      const left = Math.min(Math.max(center - infoRef.offsetWidth / 2, 0), max);
      infoRef.style.left = `${left}px`;
    }
  };

  const createDay = data => {
    const today = getDateKey();
    const isFuture = data.date > today;
    const itemRef = document.createElement('li');
    const dayRef = document.createElement('button');
    dayRef.type = 'button';
    dayRef.className = 'month-day';
    dayRef.disabled = isFuture;
    dayRef.classList.toggle('is-today', data.date === today);
    // Помаранчева рамка: воду пили, але норму не виконали
    dayRef.classList.toggle('is-partial', data.servings > 0 && data.percent < 100);

    const numberRef = document.createElement('span');
    numberRef.className = 'month-day-number';
    numberRef.textContent = data.day;
    const percentRef = document.createElement('span');
    percentRef.className = 'month-day-percent';
    percentRef.textContent = isFuture ? '' : `${data.percent}%`;
    dayRef.append(numberRef, percentRef);

    // Миша — за наведенням, палець і клавіатура — за натисканням
    dayRef.addEventListener('pointerenter', ({ pointerType }) => {
      if (pointerType === 'mouse' && !isFuture) showInfo(dayRef, data);
    });
    dayRef.addEventListener('pointerleave', ({ pointerType }) => {
      if (pointerType === 'mouse') hideInfo();
    });
    dayRef.addEventListener('click', ({ pointerType }) => {
      if (pointerType !== 'mouse' && activeRef === dayRef) hideInfo();
      else showInfo(dayRef, data);
    });

    itemRef.append(dayRef);
    return itemRef;
  };

  const render = async () => {
    const month = shownMonth;
    const days = await getMonth(month.getFullYear(), month.getMonth());
    if (month !== shownMonth) return; // вже перегорнули на інший місяць
    hideInfo();
    labelRef.textContent = `${formatMonthName(month)}, ${month.getFullYear()}`;
    nextRef.disabled = getFirstDay(new Date()) <= month;
    listRef.replaceChildren(...days.map(createDay));
  };

  const update = () => render().catch(notifyError);

  const switchMonth = shift => {
    shownMonth = getFirstDay(shownMonth, shift);
    update();
  };

  prevRef.addEventListener('click', () => switchMonth(-1));
  nextRef.addEventListener('click', () => switchMonth(1));

  document.addEventListener('click', ({ target }) => {
    if (!listRef.contains(target) && !infoRef.contains(target)) hideInfo();
  });
  document.addEventListener('keydown', ({ key }) => {
    if (key === 'Escape') hideInfo();
  });

  // Лише ширина: висота на телефоні змінюється, щойно ховається адресний рядок
  let shownWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === shownWidth) return;
    shownWidth = window.innerWidth;
    hideInfo();
  });

  on(WATER_CHANGED, update);
  update();
}
