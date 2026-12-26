import { signOut } from './api';
import { notifyError } from './notification';

const confirmRef = document.querySelector('.js-logout-confirm');

confirmRef?.addEventListener('click', async () => {
  try {
    await signOut();
    location.replace('./index.html');
  } catch (error) {
    notifyError(error);
  }
});
