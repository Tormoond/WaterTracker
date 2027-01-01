import { getCurrentUser, updateNorma } from './api';
import { bindChips } from './chips';
import { emit, WATER_CHANGED } from './events';
import { clearErrors, handleSubmit, setError } from './form';
import { formatLiters, parseDecimal } from './format';
import { closeModal, getModal } from './modal';
import { notifyError } from './notification';

// V = M * weight + T * hours
const RATES = {
  woman: { weight: 0.03, hours: 0.4 },
  man: { weight: 0.04, hours: 0.6 },
};
const MAX_WEIGHT = 500;
const MAX_HOURS = 24;

// Усе в літрах
const MIN_NORMA = 0.1;
const MAX_NORMA = 15;
const STEP = 0.1;

const modalRef = getModal('norma');

const isBetween = (value, min, max) => value >= min && value <= max;

if (modalRef) {
  const formRef = modalRef.querySelector('.js-norma-form');
  const outputRef = modalRef.querySelector('.js-norma-output');
  const calculatorRef = modalRef.querySelector('.js-norma-calculator');
  const noteRef = modalRef.querySelector('.js-norma-note');
  const resultRef = modalRef.querySelector('.js-norma-result');
  const applyRef = modalRef.querySelector('.js-norma-use');
  const { gender, weight, hours, norma } = formRef.elements;

  const renderNorma = () => {
    const liters = parseDecimal(norma.value);
    outputRef.textContent = formatLiters((liters || 0) * 1000);
    markChip(liters);
  };

  const setNorma = liters => {
    const value = Math.min(Math.max(liters, MIN_NORMA), MAX_NORMA);
    norma.value = Number(value.toFixed(2));
    setError(formRef, 'norma');
    renderNorma();
  };
  const markChip = bindChips(
    modalRef.querySelector('.js-norma-chips'),
    setNorma
  );
  const step = direction => () =>
    setNorma((parseDecimal(norma.value) || 0) + direction * STEP);

  // Порожнє поле — нуль
  const read = inputRef => parseDecimal(inputRef.value || '0');

  // Підказка, скільки пити. Норму змінює, лише якщо натиснути Use
  const renderCalculator = () => {
    const rate = RATES[gender.value];
    const errors = {
      weight: isBetween(read(weight), 0, MAX_WEIGHT)
        ? ''
        : `Enter a number from 0 to ${MAX_WEIGHT}`,
      hours: isBetween(read(hours), 0, MAX_HOURS)
        ? ''
        : `Enter a number from 0 to ${MAX_HOURS}`,
    };
    setError(formRef, 'weight', errors.weight);
    setError(formRef, 'hours', errors.hours);
    const liters =
      errors.weight || errors.hours
        ? 0
        : read(weight) * rate.weight + read(hours) * rate.hours;
    const result = Number(liters.toFixed(1));

    noteRef.textContent = `${rate.weight} L for each kilogram and ${rate.hours} L for each hour of activity`;
    resultRef.textContent = formatLiters(result * 1000);
    applyRef.hidden = !isBetween(result, MIN_NORMA, MAX_NORMA);
    applyRef.textContent = `Use ${formatLiters(result * 1000)}`;
    applyRef.value = result;
  };

  modalRef.addEventListener('modal:open', async () => {
    clearErrors(formRef);
    calculatorRef.open = false;
    weight.value = '';
    hours.value = '';
    renderCalculator();
    const user = await getCurrentUser().catch(notifyError);
    if (!user) return;
    gender.value = user.gender;
    setNorma(user.norma / 1000);
    renderCalculator();
  });

  modalRef.querySelector('.js-norma-minus').addEventListener('click', step(-1));
  modalRef.querySelector('.js-norma-plus').addEventListener('click', step(1));
  applyRef.addEventListener('click', () => setNorma(Number(applyRef.value)));

  // handleSubmit прибирає помилку поля під час введення, тож слухаємо після
  // нього: калькулятор сам вирішує, чи лишити її
  handleSubmit(formRef, {
    validate: () => ({
      norma: isBetween(parseDecimal(norma.value), MIN_NORMA, MAX_NORMA)
        ? ''
        : `Enter a number from ${MIN_NORMA} to ${MAX_NORMA}`,
    }),
    submit: async () => {
      await updateNorma(Math.round(parseDecimal(norma.value) * 1000));
      closeModal('norma');
      emit(WATER_CHANGED);
    },
  });

  formRef.addEventListener('input', ({ target }) => {
    if (target === norma) renderNorma();
    else renderCalculator();
  });
}
