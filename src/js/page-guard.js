import { getCurrentUser } from './api';
import { on, SESSION_EXPIRED } from './events';
import { notifyError } from './notification';

// <body data-page="guest"> — для гостей, "user" — лише після входу,
// "public" — для всіх
const { page } = document.body.dataset;

const checkAccess = async () => {
  const user = await getCurrentUser();
  if (page === 'user' && !user) location.replace('./signin.html');
  if (page === 'guest' && user) location.replace('./home.html');
};

checkAccess().catch(notifyError);

on(SESSION_EXPIRED, () => location.replace('./signin.html'));

// Повернення кнопкою «Назад» показує збережену копію сторінки — перевіряємо знову
window.addEventListener('pageshow', event => {
  if (event.persisted) checkAccess().catch(notifyError);
});
