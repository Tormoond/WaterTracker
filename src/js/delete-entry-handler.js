import { deleteEntry } from './api';
import { emit, WATER_CHANGED } from './events';
import { whileBusy } from './form';
import { closeModal, openModal } from './modal';
import { notifyError } from './notification';

const confirmRef = document.querySelector('.js-delete-confirm');
let deletedId = null;

export const openDeleteModal = id => {
  deletedId = id;
  openModal('delete');
};

confirmRef?.addEventListener('click', async () => {
  try {
    await whileBusy(confirmRef, () => deleteEntry(deletedId));
    closeModal('delete');
  } catch (error) {
    notifyError(error);
  }
  emit(WATER_CHANGED); // запис уже могли видалити на іншому пристрої
});
