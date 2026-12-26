import { getCurrentUser, updateNorma } from './api';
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
const MIN_NORMA = 0.1;
const MAX_NORMA = 15;

const modalRef = getModal('norma');

const isBetween = (value, min, max) => value >= min && value <= max;

if (modalRef) {
  const formRef = modalRef.querySelector('.js-norma-form');
  const resultRef = modalRef.querySelector('.js-norma-result');
  const { gender, weight, hours, norma } = formRef.elements;
  let isNormaTyped = false;

  const calculate = () => {
    const rate = RATES[gender.value];
    const liters =
      (parseDecimal(weight.value) || 0) * rate.weight +
      (parseDecimal(hours.value) || 0) * rate.hours;
    return Number(liters.toFixed(1));
  };

  const renderResult = () => {
    const liters = calculate();
    resultRef.textContent = formatLiters(liters * 1000);
    // Підставляємо розрахунок, доки людина не ввела власне число
    if (!isNormaTyped && isBetween(liters, MIN_NORMA, MAX_NORMA)) {
      norma.value = liters;
      setError(formRef, 'norma');
    }
  };

  modalRef.addEventListener('modal:open', async () => {
    clearErrors(formRef);
    isNormaTyped = false;
    weight.value = 0;
    hours.value = 0;
    const user = await getCurrentUser().catch(notifyError);
    if (!user) return;
    gender.value = user.gender;
    norma.value = user.norma / 1000;
    renderResult();
  });

  formRef.addEventListener('input', ({ target }) => {
    if (target === norma) isNormaTyped = true;
    else renderResult();
  });

  handleSubmit(formRef, {
    validate: () => ({
      weight: isBetween(parseDecimal(weight.value), 0, MAX_WEIGHT)
        ? ''
        : `Enter a number from 0 to ${MAX_WEIGHT}`,
      hours: isBetween(parseDecimal(hours.value), 0, MAX_HOURS)
        ? ''
        : `Enter a number from 0 to ${MAX_HOURS}`,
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
}
