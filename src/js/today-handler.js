import { getDay } from './api';
import { renderEntries } from './entries-list';
import { on, WATER_CHANGED } from './events';
import { notifyError } from './notification';

const HINT = 'Press one of the amounts above to add the first glass';
const listRef = document.querySelector('.js-today-list');

if (listRef) {
  let lastRender = 0;

  const render = async () => {
    const id = (lastRender += 1);
    const { entries } = await getDay();
    if (id !== lastRender) return; // уже є новіший запит
    renderEntries(listRef, entries, HINT);
  };

  const update = () => render().catch(notifyError);
  on(WATER_CHANGED, update);
  update();
}
