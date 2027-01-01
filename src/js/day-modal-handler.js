import { getDay } from './api';
import { renderEntries } from './entries-list';
import { on, WATER_CHANGED } from './events';
import { formatDate, formatLiters } from './format';
import { getModal, openModal } from './modal';
import { notifyError } from './notification';
import { openWaterModal } from './water-modal-handler';

const HINT = 'Add the water you drank that day';
const modalRef = getModal('day');
let shownDate = null;
let lastRender = 0;

const render = async () => {
  const id = (lastRender += 1);
  const date = shownDate;
  const day = await getDay(date);
  if (id !== lastRender) return; // відкрили інший день або дані вже новіші
  const setText = (name, text) => {
    modalRef.querySelector(name).textContent = text;
  };
  setText('.js-day-title', formatDate(date));
  setText('.js-day-total', formatLiters(day.total));
  setText('.js-day-norma', formatLiters(day.norma));
  setText('.js-day-percent', `${day.percent}%`);
  renderEntries(modalRef.querySelector('.js-day-list'), day.entries, HINT);
};

// Записи будь-якого дня з календаря. date: 'YYYY-MM-DD'
export const openDayModal = async date => {
  shownDate = date;
  try {
    await render(); // спершу дані, щоб вікно не змінювало висоту
    openModal('day');
  } catch (error) {
    notifyError(error);
  }
};

if (modalRef) {
  modalRef
    .querySelector('.js-day-add')
    .addEventListener('click', () => openWaterModal({ date: shownDate }));

  on(WATER_CHANGED, () => {
    if (modalRef.open) render().catch(notifyError);
  });
}
