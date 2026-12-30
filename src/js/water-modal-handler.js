import { addEntry, updateEntry } from './api';
import { bindChips } from './chips';
import { emit, WATER_CHANGED } from './events';
import { clearErrors, handleSubmit, setError } from './form';
import { getTimeValue } from './format';
import { closeModal, getModal, openModal } from './modal';

const STEP = 50;
const GLASS = 250;
const MIN_AMOUNT = 1;
const MAX_AMOUNT = 5000;

const modalRef = getModal('water');
let edited = {};

// Без entry — новий запис, з entry — редагування.
// date — день, до якого додаємо; без нього — сьогодні
export const openWaterModal = ({ entry, date } = {}) => {
  edited = { entry, date };
  openModal('water');
};

if (modalRef) {
  const formRef = modalRef.querySelector('.js-water-form');
  const titleRef = modalRef.querySelector('.js-water-title');
  const outputRef = modalRef.querySelector('.js-water-output');
  const { amount: amountRef, time: timeRef } = formRef.elements;

  const getAmount = () =>
    /^\d+$/.test(amountRef.value.trim()) ? Number(amountRef.value) : NaN;

  const renderAmount = () => {
    outputRef.textContent = `${getAmount() || 0} ml`;
    markChip(getAmount());
  };

  const setAmount = amount => {
    amountRef.value = Math.min(Math.max(amount, STEP), MAX_AMOUNT);
    setError(formRef, 'amount');
    renderAmount();
  };
  const markChip = bindChips(
    modalRef.querySelector('.js-water-chips'),
    setAmount
  );

  modalRef.addEventListener('modal:open', () => {
    const { entry } = edited;
    clearErrors(formRef);
    titleRef.textContent = entry ? 'Edit entry' : 'Add water';
    amountRef.value = entry?.amount ?? GLASS;
    timeRef.value = entry?.time ?? getTimeValue();
    renderAmount();
  });

  modalRef
    .querySelector('.js-water-minus')
    .addEventListener('click', () => setAmount((getAmount() || 0) - STEP));
  modalRef
    .querySelector('.js-water-plus')
    .addEventListener('click', () => setAmount((getAmount() || 0) + STEP));
  amountRef.addEventListener('input', renderAmount);

  handleSubmit(formRef, {
    validate: () => ({
      amount:
        getAmount() >= MIN_AMOUNT && getAmount() <= MAX_AMOUNT
          ? ''
          : `Enter a whole number from ${MIN_AMOUNT} to ${MAX_AMOUNT}`,
      time: timeRef.value ? '' : 'Enter the time',
    }),
    submit: async () => {
      const { entry, date } = edited;
      const data = { amount: getAmount(), time: timeRef.value };
      if (entry) await updateEntry(entry.id, data);
      else await addEntry({ ...data, date });
      closeModal('water');
      emit(WATER_CHANGED);
    },
  });

  document
    .querySelectorAll('.js-add-water')
    .forEach(ref => ref.addEventListener('click', () => openWaterModal()));
}
