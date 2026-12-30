import { deleteEntry } from './api';
import { emit, WATER_CHANGED } from './events';
import { whileBusy } from './form';
import { closeModal, openModal } from './modal';
import { notifyError } from './notification';

const confirmRef = document.querySelector('.js-delete-confirm');
let deletedId = null;
let removeRow = null;

// onDeleted прибирає рядок одразу: доки список оновлюється, його могли б
// видалити вдруге
export const openDeleteModal = (id, onDeleted) => {
  deletedId = id;
  removeRow = onDeleted;
  openModal('delete');
};

confirmRef?.addEventListener('click', async () => {
  try {
    await whileBusy(confirmRef, () => deleteEntry(deletedId));
    removeRow();
    closeModal('delete');
  } catch (error) {
    notifyError(error);
  }
  emit(WATER_CHANGED); // запис уже могли видалити на іншому пристрої
});
