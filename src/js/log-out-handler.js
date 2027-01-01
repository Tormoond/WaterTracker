import { signOut } from './api';
import { whileBusy } from './form';
import { notifyError } from './notification';

const confirmRef = document.querySelector('.js-logout-confirm');

confirmRef?.addEventListener('click', async () => {
  try {
    await whileBusy(confirmRef, signOut);
    location.replace('./index.html');
  } catch (error) {
    notifyError(error);
  }
});
