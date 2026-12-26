import { getToday } from './api';
import { on, WATER_CHANGED } from './events';
import { formatLiters } from './format';
import { notifyError } from './notification';

const progressRef = document.querySelector('.js-progress');

if (progressRef) {
  const normaRef = document.querySelector('.js-daily-norma');
  const barRef = progressRef.querySelector('.js-progress-bar');
  const valueRef = progressRef.querySelector('.js-progress-value');

  const render = async () => {
    const { norma, percent } = await getToday();
    normaRef.textContent = formatLiters(norma);
    valueRef.textContent = `${percent}%`;
    barRef.setAttribute('aria-valuenow', percent);
    progressRef.style.setProperty('--progress', `${percent}%`);
    progressRef.classList.toggle('is-near-start', percent < 15);
    progressRef.classList.toggle('is-near-end', percent > 84);
  };

  const update = () => render().catch(notifyError);
  on(WATER_CHANGED, update);
  update();
}
