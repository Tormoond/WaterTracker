import { useState } from 'react';
import { View } from 'react-native';
import { addEntry, updateEntry } from '../api';
import { AppModal } from '../components/app-modal';
import { AppText } from '../components/app-text';
import { Button } from '../components/button';
import { Counter } from '../components/counter';
import { ErrorText, Field } from '../components/field';
import { Icon } from '../components/svg';
import { useStyles } from '../context/theme-context';
import { formatTime, getTimeValue, maskTime } from '../helpers/format';
import { useForm } from '../helpers/use-form';
import { checkRange, checkTime, parseWhole } from '../helpers/validate';
import { RADIUS } from '../theme';

const STEP = 50;
const MAX_AMOUNT = 5000;
const BOLD = { size: 18, weight: 500 };

const createStyles = colors => ({
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 12,
    marginBottom: 24,
    paddingVertical: 8,
    paddingHorizontal: 24,
    borderRadius: RADIUS,
    backgroundColor: colors.surface,
  },
});

// Без entry — новий запис, з entry — редагування.
// date — день, до якого додаємо; без нього — сьогодні
export const WaterModal = ({ date, entry, onClose, onSaved }) => {
  const styles = useStyles(createStyles);
  const { errors, isBusy, clearError, submit } = useForm();
  const [amount, setAmount] = useState(String(entry?.amount ?? STEP));
  const [time, setTime] = useState(entry?.time ?? getTimeValue());

  const value = parseWhole(amount);
  const total = `${value || 0}ml`;

  const changeAmount = direction => {
    const next = (value || 0) + direction * STEP;
    setAmount(String(Math.min(Math.max(next, 0), MAX_AMOUNT)));
    clearError('amount');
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
      }
    );

  return (
    <AppModal
      title={entry ? 'Edit the entered amount of water' : 'Add water'}
      onClose={onClose}
    >
      {entry && (
        <View style={styles.preview}>
          <Icon name="glass" size={36} />
          <AppText size={18} color="accent">{`${entry.amount} ml`}</AppText>
          <AppText size={12}>{formatTime(entry.time)}</AppText>
        </View>
      )}
      <AppText {...BOLD}>
        {entry ? 'Correct entered data:' : 'Choose a value:'}
      </AppText>
      <AppText style={{ marginTop: 16 }}>Amount of water:</AppText>
      <Counter value={total} step="50 ml" onStep={changeAmount} />
      <Field
        label="Recording time:"
        value={time}
        error={errors.time}
        keyboardType="number-pad"
        maxLength={5}
        onChangeText={text => {
          setTime(maskTime(text, time));
          clearError('time');
        }}
        style={{ marginTop: 24 }}
      />
      <Field
        label="Enter the value of the water used:"
        labelProps={BOLD}
        value={amount}
        error={errors.amount}
        keyboardType="number-pad"
        maxLength={4}
        onChangeText={text => {
          setAmount(text);
          clearError('amount');
        }}
        style={{ marginTop: 24 }}
      />
      <AppText
        {...BOLD}
        weight={700}
        color="accent"
        style={{ marginVertical: 24, textAlign: 'center' }}
      >
        {total}
      </AppText>
      <ErrorText style={{ marginBottom: 12 }}>{errors.form}</ErrorText>
      <Button title="Save" isBusy={isBusy} onPress={save} />
    </AppModal>
  );
};
