import { emit, WATER_CHANGED } from './events';
import { getDateKey } from './format';

// Вкладка могла лишитися відкритою з учора: оновлюємо «сьогодні» при поверненні
let shownDate = getDateKey();

if (document.body.dataset.page === 'user') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || shownDate === getDateKey()) return;
    shownDate = getDateKey();
    emit(WATER_CHANGED);
  });
}
