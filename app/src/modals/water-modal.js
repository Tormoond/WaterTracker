import { useRef, useState } from 'react';
import { View } from 'react-native';
import { addEntry, updateEntry } from '../api';
import { AppModal } from '../components/app-modal';
import { Button } from '../components/button';
import { Chips } from '../components/chips';
import { Counter } from '../components/counter';
import { ErrorText, Field } from '../components/field';
import { getTimeValue, maskTime } from '../helpers/format';
import { useForm } from '../helpers/use-form';
import { checkRange, checkTime, parseWhole } from '../helpers/validate';

const STEP = 50;
const MAX_AMOUNT = 5000;
const GLASS = 250;
// чашка, склянка, бляшанка, пляшка
const AMOUNTS = [150, 250, 330, 500].map(value => ({
  value,
  label: `${value} ml`,
}));

// Без entry — новий запис, з entry — редагування.
// date — день, до якого додаємо; без нього — сьогодні
export const WaterModal = ({ date, entry, onClose, onSaved }) => {
  const sheet = useRef(null);
  const { errors, isBusy, clearError, submit } = useForm();
  const [amount, setAmount] = useState(String(entry?.amount ?? GLASS));
  const [time, setTime] = useState(entry?.time ?? getTimeValue());
  const value = parseWhole(amount);

  const changeAmount = text => {
    setAmount(text);
    clearError('amount');
  };
  const step = direction => {
    const next = (value || 0) + direction * STEP;
    changeAmount(String(Math.min(Math.max(next, STEP), MAX_AMOUNT)));
  };

  const save = () =>
    submit(
      {
        time: checkTime(time),
        amount: checkRange(value, 1, MAX_AMOUNT, 'whole number'),
      },
      async () => {
        const data = { amount: value, time };
        await (entry
          ? updateEntry(entry.id, data)
          : addEntry({ ...data, date }));
        onSaved();
        sheet.current?.close();
      }
    );

  return (
    <AppModal
      ref={sheet}
      title={entry ? 'Edit entry' : 'Add water'}
      onClose={onClose}
    >
      <View style={{ gap: 20 }}>
        <Counter value={`${value || 0} ml`} step="50 ml" onStep={step} />
        <Chips
          options={AMOUNTS}
          value={value}
          onChange={preset => changeAmount(String(preset))}
        />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Field
            label="Own amount, ml"
            value={amount}
            error={errors.amount}
            keyboardType="number-pad"
            maxLength={4}
            onChangeText={changeAmount}
            style={{ flex: 1 }}
          />
          <Field
            label="Time"
            value={time}
            error={errors.time}
            keyboardType="number-pad"
            maxLength={5}
            onChangeText={text => {
              setTime(maskTime(text, time));
              clearError('time');
            }}
            style={{ flex: 1 }}
          />
        </View>
        <ErrorText>{errors.form}</ErrorText>
        <Button title="Save" isBusy={isBusy} onPress={save} />
      </View>
    </AppModal>
  );
};
