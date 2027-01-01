import { ApiError } from './api/api-error';

const VISIBLE_TIME = 3000;
const ACTION_TIME = 6000; // щоб встигнути натиснути Undo
let notificationRef = null;
let textRef = null;
let actionRef = null;
let timerId = null;

const create = () => {
  notificationRef = document.createElement('div');
  notificationRef.className = 'notification';
  notificationRef.setAttribute('role', 'status');
  textRef = document.createElement('span');
  textRef.className = 'notification-text';
  actionRef = document.createElement('button');
  actionRef.type = 'button';
  actionRef.className = 'notification-action';
  notificationRef.append(textRef, actionRef);
};

const hide = () => notificationRef.classList.remove('is-visible');

// notify('250 ml added', { action: 'Undo', onAction })
export const notify = (message, { isError = false, action, onAction } = {}) => {
  if (!notificationRef) create();
  // Відкритий <dialog> перекриває всю сторінку, тож показуємо всередині
  // найвищого з них
  const parentRef =
    [...document.querySelectorAll('dialog[open]')].at(-1) ?? document.body;
  if (notificationRef.parentElement !== parentRef) {
    hide();
    parentRef.append(notificationRef);
    notificationRef.getBoundingClientRect(); // щоб спрацювала анімація появи
  }
  textRef.textContent = message;
  actionRef.hidden = !action;
  actionRef.textContent = action ?? '';
  actionRef.onclick = () => {
    hide();
    onAction?.();
  };
  notificationRef.classList.toggle('is-error', isError);
  notificationRef.classList.add('is-visible');
  clearTimeout(timerId);
  timerId = setTimeout(hide, action ? ACTION_TIME : VISIBLE_TIME);
};

export const notifyError = error => {
  if (error.isSessionExpired) return; // page-guard уже веде на сторінку входу
  const isExpected = error instanceof ApiError;
  if (!isExpected) console.error(error);
  notify(isExpected ? error.message : 'Something went wrong', {
    isError: true,
  });
};
