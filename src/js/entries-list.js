import { createIcon } from './create-icon';
import { openDeleteModal } from './delete-entry-handler';
import { formatTime, getVessel } from './format';
import { openWaterModal } from './water-modal-handler';

const createText = (tag, className, text) => {
  const ref = document.createElement(tag);
  ref.className = className;
  ref.textContent = text;
  return ref;
};

const createButton = (className, label, onClick) => {
  const ref = document.createElement('button');
  ref.type = 'button';
  ref.className = className;
  ref.setAttribute('aria-label', label);
  ref.addEventListener('click', onClick);
  return ref;
};

const createItem = entry => {
  const time = formatTime(entry.time);
  const label = `${entry.amount} ml, ${time}`;
  const itemRef = document.createElement('li');
  itemRef.className = 'entries-item';
  itemRef.dataset.entry = entry.id;

  const linkRef = createButton('entries-link', `Edit ${label}`, () =>
    openWaterModal({ entry })
  );
  linkRef.append(
    createIcon(getVessel(entry.amount), 24, 'entries-icon'),
    createText('span', 'entries-amount', `${entry.amount} ml`),
    createText('span', 'entries-time', time)
  );
  const deleteRef = createButton(
    'icon-button entries-delete',
    `Delete ${label}`,
    () => openDeleteModal(entry.id)
  );
  deleteRef.append(createIcon('icon-trash', 20));

  itemRef.append(linkRef, deleteRef);
  return itemRef;
};

const createEmpty = hint => {
  const ref = createText('li', 'entries-empty', '');
  ref.append(createText('b', '', 'No notes yet'), createText('span', '', hint));
  return ref;
};

// Записи дня: натиснули рядок — редагуємо. hint — підказка для порожнього дня
export const renderEntries = (listRef, entries, hint) =>
  listRef.replaceChildren(
    ...(entries.length ? entries.map(createItem) : [createEmpty(hint)])
  );
