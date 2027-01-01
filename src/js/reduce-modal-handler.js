import { whileBusy } from './form';
import { getModal, openModal } from './modal';
import { notifyError } from './notification';

const modalRef = getModal('reduce');
const confirmRef = document.querySelector('.js-reduce-confirm');
let onConfirm = null;
let reducing = null;

confirmRef?.addEventListener('click', async () => {
  reducing = whileBusy(confirmRef, onConfirm);
  try {
    await reducing;
    modalRef.close();
  } catch (error) {
    modalRef.close(); // спершу закриваємо, щоб повідомлення лишилося на сторінці
    notifyError(error);
  }
});

// Питає, чи зменшити воду. Повертає true, якщо зменшували:
// навіть невдала спроба могла змінити частину записів
export const askToReduce = async (amount, action) => {
  modalRef.querySelector('.js-reduce-text').textContent =
    `Reduce today's water by ${amount} ml? The latest entries will change.`;
  onConfirm = action;
  reducing = null;
  openModal('reduce');
  await new Promise(resolve => {
    modalRef.addEventListener('close', resolve, { once: true });
  });
  await reducing?.catch(() => {}); // вікно могли закрити, доки зберігаємо
  return reducing !== null;
};
