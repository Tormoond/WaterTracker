import { deleteEntry } from './api';
import { emit, WATER_CHANGED } from './events';
import { whileBusy } from './form';
import { closeModal, openModal } from './modal';
import { notifyError } from './notification';

const confirmRef = document.querySelector('.js-delete-confirm');
let deletedId = null;

// Прибираємо рядок одразу: доки список оновлюється, його могли б видалити
// вдруге. Шукаємо за id, бо список могли перемалювати, доки чекали сервер
const removeRows = id =>
  document
    .querySelectorAll(`[data-entry="${CSS.escape(id)}"]`)
    .forEach(ref => ref.remove());

export const openDeleteModal = id => {
  deletedId = id;
  openModal('delete');
};

confirmRef?.addEventListener('click', async () => {
  try {
    await whileBusy(confirmRef, () => deleteEntry(deletedId));
    removeRows(deletedId);
    closeModal('delete');
  } catch (error) {
    notifyError(error);
  }
  emit(WATER_CHANGED); // запис уже могли видалити на іншому пристрої
});
