import { addEntry, updateEntry } from './api';
import { emit, WATER_CHANGED } from './events';
import { clearErrors, handleSubmit, setError } from './form';
import { formatTime, getTimeValue } from './format';
import { closeModal, getModal, openModal } from './modal';

const STEP = 50;
const MIN_AMOUNT = 1;
const MAX_AMOUNT = 5000;

const modalRef = getModal('water');
let editedEntry = null;

// Без аргументу — новий запис, із записом — редагування
export const openWaterModal = (entry = null) => {
  editedEntry = entry;
  openModal('water');
};

if (modalRef) {
  const formRef = modalRef.querySelector('.js-water-form');
  const titleRef = modalRef.querySelector('.modal-title');
  const subtitleRef = modalRef.querySelector('.js-water-subtitle');
  const previewRef = modalRef.querySelector('.js-water-preview');
  const outputRefs = modalRef.querySelectorAll('.js-water-output');
  const { amount: amountRef, time: timeRef } = formRef.elements;

  const getAmount = () =>
    /^\d+$/.test(amountRef.value.trim()) ? Number(amountRef.value) : NaN;

  const renderAmount = () => {
    outputRefs.forEach(ref => {
      ref.textContent = `${getAmount() || 0}ml`;
    });
  };

  const changeAmount = step => {
    const amount = (getAmount() || 0) + step;
    amountRef.value = Math.min(Math.max(amount, 0), MAX_AMOUNT);
    setError(formRef, 'amount');
    renderAmount();
  };

  modalRef.addEventListener('modal:open', () => {
    const entry = editedEntry;
    clearErrors(formRef);
    titleRef.textContent = entry ? 'Edit the entered amount of water' : 'Add water';
    subtitleRef.textContent = entry ? 'Correct entered data:' : 'Choose a value:';
    previewRef.hidden = !entry;
    if (entry) {
      previewRef.querySelector('.js-preview-amount').textContent =
        `${entry.amount} ml`;
      previewRef.querySelector('.js-preview-time').textContent = formatTime(
        entry.time
      );
    }
    amountRef.value = entry?.amount ?? STEP;
    timeRef.value = entry?.time ?? getTimeValue();
    renderAmount();
  });

  modalRef
    .querySelector('.js-water-minus')
    .addEventListener('click', () => changeAmount(-STEP));
  modalRef
    .querySelector('.js-water-plus')
    .addEventListener('click', () => changeAmount(STEP));
  amountRef.addEventListener('input', renderAmount);

  handleSubmit(formRef, {
    validate: () => ({
      time: timeRef.value ? '' : 'Enter the time',
      amount:
        getAmount() >= MIN_AMOUNT && getAmount() <= MAX_AMOUNT
          ? ''
          : `Enter a whole number from ${MIN_AMOUNT} to ${MAX_AMOUNT}`,
    }),
    submit: async () => {
      const data = { amount: getAmount(), time: timeRef.value };
      if (editedEntry) await updateEntry(editedEntry.id, data);
      else await addEntry(data);
      closeModal('water');
      emit(WATER_CHANGED);
    },
  });

  document
    .querySelectorAll('.js-add-water')
    .forEach(ref => ref.addEventListener('click', () => openWaterModal()));
}
