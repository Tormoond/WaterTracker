import { getCurrentUser } from './api';
import { renderAvatar } from './avatar';
import { on, USER_CHANGED } from './events';
import { notifyError } from './notification';

const menuRef = document.querySelector('.js-user-menu');

// Ім'я, пошта й фото є в меню шапки та на вкладці Profile
const render = user => {
  if (!user) return;
  const setText = (name, text) =>
    document.querySelectorAll(name).forEach(ref => {
      ref.textContent = text;
    });
  setText('.js-user-name', user.name);
  setText('.js-user-email', user.email);
  document
    .querySelectorAll('.js-user-avatar')
    .forEach(ref => renderAvatar(ref, user));
};

if (menuRef) {
  const toggleRef = menuRef.querySelector('.js-user-menu-toggle');
  const listRef = menuRef.querySelector('.js-user-menu-list');

  const setOpen = isOpen => {
    listRef.hidden = !isOpen;
    toggleRef.setAttribute('aria-expanded', String(isOpen));
  };

  toggleRef.addEventListener('click', () => setOpen(listRef.hidden));
  listRef.addEventListener('click', () => setOpen(false));

  document.addEventListener('click', ({ target }) => {
    if (!menuRef.contains(target)) setOpen(false);
  });
  document.addEventListener('keydown', ({ key }) => {
    if (key !== 'Escape' || listRef.hidden) return;
    setOpen(false);
    toggleRef.focus();
  });

  on(USER_CHANGED, render);
  getCurrentUser().then(render).catch(notifyError);
}
