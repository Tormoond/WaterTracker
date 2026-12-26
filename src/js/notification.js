import { ApiError } from './api/api-error';

const VISIBLE_TIME = 3000;
let notificationRef = null;
let timerId = null;

export const notify = (message, type = 'success') => {
  if (!notificationRef) {
    notificationRef = document.createElement('div');
    notificationRef.className = 'notification';
    notificationRef.setAttribute('role', 'status');
  }
  // Відкритий <dialog> перекриває всю сторінку, тож показуємо всередині нього
  const parentRef = document.querySelector('dialog[open]') ?? document.body;
  if (notificationRef.parentElement !== parentRef) {
    parentRef.append(notificationRef);
    notificationRef.getBoundingClientRect(); // щоб спрацювала анімація появи
  }
  notificationRef.textContent = message;
  notificationRef.classList.toggle('is-error', type === 'error');
  notificationRef.classList.add('is-visible');
  clearTimeout(timerId);
  timerId = setTimeout(
    () => notificationRef.classList.remove('is-visible'),
    VISIBLE_TIME
  );
};

export const notifyError = error => {
  if (error.isSessionExpired) return; // page-guard уже веде на сторінку входу
  const isExpected = error instanceof ApiError;
  if (!isExpected) console.error(error);
  notify(isExpected ? error.message : 'Something went wrong', 'error');
};
