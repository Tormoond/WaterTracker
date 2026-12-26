import { getToday } from './api';
import { createIcon } from './create-icon';
import { on, WATER_CHANGED } from './events';
import { formatTime } from './format';
import { openDeleteModal } from './delete-entry-handler';
import { notifyError } from './notification';
import { openWaterModal } from './water-modal-handler';

const listRef = document.querySelector('.js-today-list');

const createText = (className, text) => {
  const ref = document.createElement('span');
  ref.className = className;
  ref.textContent = text;
  return ref;
};

const createButton = (icon, className, label, onClick) => {
  const ref = document.createElement('button');
  ref.type = 'button';
  ref.className = `today-item-button ${className}`;
  ref.setAttribute('aria-label', label);
  ref.append(createIcon(icon, 16));
  ref.addEventListener('click', onClick);
  return ref;
};

const createItem = entry => {
  const label = `${entry.amount} ml, ${formatTime(entry.time)}`;
  const itemRef = document.createElement('li');
  itemRef.className = 'today-item';

  const actionsRef = document.createElement('div');
  actionsRef.className = 'today-item-actions';
  actionsRef.append(
    createButton('icon-edit', 'is-edit', `Edit ${label}`, () =>
      openWaterModal(entry)
    ),
    createButton('icon-trash', 'is-delete', `Delete ${label}`, () =>
      openDeleteModal(entry.id)
    )
  );

  itemRef.append(
    createIcon('icon-glass', 36, 'today-item-icon'),
    createText('today-item-amount', `${entry.amount} ml`),
    createText('today-item-time', formatTime(entry.time)),
    actionsRef
  );
  return itemRef;
};

if (listRef) {
  const render = async () => {
    const { entries } = await getToday();
    if (entries.length) {
      listRef.replaceChildren(...entries.map(createItem));
      return;
    }
    const emptyRef = document.createElement('li');
    emptyRef.className = 'today-empty';
    emptyRef.textContent = 'No notes yet';
    listRef.replaceChildren(emptyRef);
  };

  const update = () => render().catch(notifyError);
  on(WATER_CHANGED, update);
  update();
}
