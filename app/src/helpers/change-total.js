import { addEntry, deleteEntry, updateEntry } from '../api';
import { getTimeValue } from './format';

const MAX_AMOUNT = 5000; // більший запис сервер не прийме

// Додає випите одним записом, а дуже велику кількість — кількома
export const addWater = async amount => {
  for (let left = amount; left > 0; left -= MAX_AMOUNT) {
    await addEntry({
      amount: Math.min(left, MAX_AMOUNT),
      time: getTimeValue(),
    });
  }
};

// Зменшує випите, починаючи з останніх записів дня
export const reduceWater = async (entries, amount) => {
  let left = amount;
  for (const { id, amount: saved, time } of [...entries].reverse()) {
    if (left <= 0) return;
    if (saved <= left) await deleteEntry(id);
    else await updateEntry(id, { amount: saved - left, time });
    left -= saved;
  }
};
