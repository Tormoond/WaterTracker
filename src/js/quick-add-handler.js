import { addEntry, deleteEntry } from './api';
import { emit, WATER_CHANGED, WATER_EXPECTED } from './events';
import { getTimeValue } from './format';
import { notify, notifyError } from './notification';

let saving = 0; // скільки змін ще в дорозі до сервера

// Кілька швидких змін поспіль: свіжі дані беремо після останньої,
// щоб щойно показана вода не зникала на мить
const save = async action => {
  saving += 1;
  try {
    await action();
  } catch (error) {
    notifyError(error);
  }
  saving -= 1;
  if (saving === 0) emit(WATER_CHANGED);
};

// Кнопки «+250 ml»: вода додається одразу, без вікна
document.querySelectorAll('.js-quick-add').forEach(buttonRef => {
  const amount = Number(buttonRef.dataset.amount);
  buttonRef.addEventListener('click', () => {
    const saved = addEntry({ amount, time: getTimeValue() });
    emit(WATER_EXPECTED, amount);
    notify(`${amount} ml added`, {
      action: 'Undo',
      onAction: () =>
        save(async () => {
          const { id } = await saved;
          await deleteEntry(id);
        }),
    });
    save(() => saved);
  });
});
