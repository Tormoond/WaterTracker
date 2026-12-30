import { getDay } from './api';
import { addWater, reduceWater } from './change-total';
import { emit, on, TAB_CHANGED, WATER_CHANGED, WATER_EXPECTED } from './events';
import { formatLiters, formatToday, getDateKey } from './format';
import { createBottle, isStill, toWaterY } from './live-bottle';
import { notifyError } from './notification';
import { askToReduce } from './reduce-modal-handler';
import { bindSlider } from './water-slider';

const STEP = 50; // мл; бігунок рухає воду такими кроками

const dailyRef = document.querySelector('.js-daily');

if (dailyRef) {
  const dateRef = dailyRef.querySelector('.js-daily-date');
  const totalRef = dailyRef.querySelector('.js-daily-total');
  // ще одна — на вкладці Profile
  const normaRefs = document.querySelectorAll('.js-daily-norma');
  const statusRef = dailyRef.querySelector('.js-daily-status');
  const sliderRef = dailyRef.querySelector('.js-slider');
  const valueRef = dailyRef.querySelector('.js-progress-value');
  const bottle = createBottle(dailyRef.querySelector('.js-bottle'));

  let day = null; // останні дані із сервера
  let dragTotal = null; // мл, доки рухаємо бігунок і зберігаємо
  let isSaving = false;
  let shownPercent = null; // що зараз показує пляшка
  let isGoalWaiting = false; // фонтан чекає, доки пляшку буде видно
  let loading = null;
  let lastRequest = 0;

  // --- Що на екрані ---

  const setLevel = percent => {
    dailyRef.style.setProperty('--level', percent / 100);
    dailyRef.style.setProperty('--water-y', toWaterY(percent));
  };

  // Норму перевиконано, а бігунок праворуч: це не зміна
  const getChange = total =>
    total === day.norma && day.total > total ? 0 : total - day.total;

  const setStatus = (text, state) => {
    statusRef.textContent = text;
    statusRef.classList.toggle('is-done', state === 'done');
    statusRef.classList.toggle('is-change', state === 'change');
  };

  const renderText = () => {
    const { norma, total, percent } = day;
    const change = dragTotal === null ? 0 : getChange(dragTotal);
    totalRef.textContent = formatLiters(change === 0 ? total : dragTotal);
    normaRefs.forEach(ref => {
      ref.textContent = formatLiters(norma);
    });
    const shown =
      dragTotal === null ? percent : Math.floor((dragTotal / norma) * 100);
    valueRef.textContent = `${shown}%`;
    dailyRef.classList.toggle('is-full', shown === 100); // світло золоте
    sliderRef.setAttribute('aria-valuenow', percent);
    if (change !== 0) {
      setStatus(`${change > 0 ? '+' : '−'}${Math.abs(change)} ml`, 'change');
    } else if (percent === 100) {
      setStatus('Well done!', 'done');
    } else {
      setStatus(`${norma - total} ml left to the norma`);
    }
  };

  // Норму могли виконати у вікні чи на іншій вкладці
  const tryCelebrate = () => {
    const isSeen =
      dailyRef.offsetParent && !document.querySelector('dialog[open]');
    if (!isGoalWaiting || !isSeen) return;
    isGoalWaiting = false;
    window.scrollTo({ top: 0, behavior: isStill() ? 'auto' : 'smooth' });
    bottle.celebrate();
  };

  // isMoved — воду щойно рухав бігунок
  const render = isMoved => {
    const previous = shownPercent;
    const { percent } = day;
    shownPercent = percent;
    dateRef.textContent = formatToday();
    renderText();
    setLevel(percent);
    if (percent < 100) isGoalWaiting = false;
    if (previous === null) {
      bottle.fall();
    } else if (previous < 100 && percent === 100) {
      isGoalWaiting = true;
      tryCelebrate();
    } else if (previous !== percent || isMoved) {
      bottle.slosh();
    }
  };

  // --- Дані ---

  const load = async () => {
    const request = (lastRequest += 1);
    try {
      const answer = await getDay();
      if (request !== lastRequest) return; // уже є новіший запит
      day = answer;
      if (dragTotal === null) render();
    } catch (error) {
      notifyError(error);
      if (shownPercent !== null) return;
      shownPercent = 0; // без даних пляшка падає порожня
      bottle.fall();
    }
  };

  const update = () => {
    loading = load();
  };

  // Щойно додана вода видна одразу, а сервер зберігає її тим часом
  const expect = amount => {
    if (!day || dragTotal !== null || day.date !== getDateKey()) return;
    lastRequest += 1; // відповідь на старіший запит цієї води ще не знає
    const total = day.total + amount;
    const percent = Math.min(100, Math.floor((total / day.norma) * 100));
    day = { ...day, total, percent };
    render();
  };

  // --- Бігунок ---

  // 30% -> мл, кратні 50. Правий край — рівно норма
  const toTotal = percent =>
    percent >= 100
      ? day.norma
      : Math.min(
          Math.round((percent * day.norma) / 100 / STEP) * STEP,
          day.norma
        );

  // Праворуч — додаємо воду, ліворуч — питаємо, чи зменшити.
  // Повертає false, якщо передумали
  const changeTotal = async total => {
    // Уже настав новий день, а на екрані ще вчорашній
    if (day.date !== getDateKey()) return true;
    const change = total - day.total;
    if (change < 0) {
      return askToReduce(-change, () => reduceWater(day.entries, -change));
    }
    await addWater(change);
    return true;
  };

  // Вода й бігунок стають на місце за справжніми даними
  const settle = () => {
    dragTotal = null;
    dailyRef.classList.remove('is-dragging');
    render(true);
  };

  const drop = async percent => {
    dragTotal = toTotal(percent);
    dailyRef.classList.remove('is-dragging');
    if (getChange(dragTotal) === 0) {
      settle();
      return;
    }
    setLevel((dragTotal / day.norma) * 100);
    renderText();
    isSaving = true;
    let isChanged = true;
    try {
      isChanged = await changeTotal(dragTotal);
    } catch (error) {
      notifyError(error);
    }
    if (isChanged) {
      emit(WATER_CHANGED);
      await loading;
    }
    isSaving = false;
    settle();
  };

  bindSlider(sliderRef, {
    canDrag: () => Boolean(day) && !isSaving,
    getPercent: () => day.percent,
    onDrag: percent => {
      dragTotal = toTotal(percent);
      dailyRef.classList.add('is-dragging');
      setLevel(percent);
      renderText();
    },
    onDrop: drop,
    onCancel: settle,
  });

  dateRef.textContent = formatToday();
  on(WATER_CHANGED, update);
  on(WATER_EXPECTED, expect);
  on(TAB_CHANGED, tryCelebrate);
  // close не спливає від вікна до документа, тож ловимо його на зануренні
  document.addEventListener('close', tryCelebrate, true);
  update();
}
