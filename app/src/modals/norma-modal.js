import { useRef, useState } from 'react';
import { View } from 'react-native';
import { updateNorma } from '../api';
import { AppModal } from '../components/app-modal';
import { AppText } from '../components/app-text';
import { Button, TextButton } from '../components/button';
import { Chips } from '../components/chips';
import { Counter } from '../components/counter';
import { ErrorText, Field } from '../components/field';
import { RadioGroup } from '../components/radio-group';
import { useAuth } from '../context/auth-context';
import { useStyles } from '../context/theme-context';
import { formatLiters } from '../helpers/format';
import { useForm } from '../helpers/use-form';
import { checkRange, parseDecimal } from '../helpers/validate';
import { CURVE, RADIUS } from '../theme';

// Усе в літрах
const MIN_NORMA = 0.1;
const MAX_NORMA = 15;
const STEP = 0.1;
const PRESETS = [1.5, 2, 2.5, 3].map(value => ({ value, label: `${value} L` }));

// V = M * weight + T * hours
const RATES = {
  woman: { weight: 0.03, hours: 0.4 },
  man: { weight: 0.04, hours: 0.6 },
};

const createStyles = colors => ({
  calculator: {
    gap: 16,
    padding: 16,
    borderRadius: RADIUS.card,
    backgroundColor: colors.surface,
    ...CURVE,
  },
});

// Підказка, скільки пити. Норму змінює, лише якщо натиснути Use
const Calculator = ({ onUse }) => {
  const styles = useStyles(createStyles);
  const { user } = useAuth();
  const [gender, setGender] = useState(user.gender);
  const [weight, setWeight] = useState('');
  const [hours, setHours] = useState('');

  const errors = {
    weight: checkRange(parseDecimal(weight || '0'), 0, 500),
    hours: checkRange(parseDecimal(hours || '0'), 0, 24),
  };
  const rate = RATES[gender];
  const result =
    errors.weight || errors.hours
      ? 0
      : Math.round(
          (parseDecimal(weight || '0') * rate.weight +
            parseDecimal(hours || '0') * rate.hours) *
            10
        ) / 10;

  return (
    <View style={styles.calculator}>
      <RadioGroup
        value={gender}
        onChange={setGender}
        options={[
          { value: 'woman', label: 'For woman' },
          { value: 'man', label: 'For man' },
        ]}
      />
      <Field
        label="Your weight, kg"
        value={weight}
        placeholder="0"
        error={errors.weight}
        keyboardType="decimal-pad"
        onChangeText={setWeight}
      />
      <Field
        label="Hours of sport or hard physical work a day"
        value={hours}
        placeholder="0"
        error={errors.hours}
        keyboardType="decimal-pad"
        onChangeText={setHours}
      />
      <AppText size={14} color="note">
        {`${rate.weight} L for each kilogram and ${rate.hours} L for each hour of activity`}
      </AppText>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <AppText style={{ flex: 1 }}>You need daily</AppText>
        <AppText size={20} weight={700} color="action">
          {formatLiters(result * 1000)}
        </AppText>
      </View>
      {result >= MIN_NORMA && result <= MAX_NORMA && (
        <Button
          title={`Use ${formatLiters(result * 1000)}`}
          kind="secondary"
          onPress={() => onUse(result)}
        />
      )}
    </View>
  );
};

export const NormaModal = ({ onClose, onSaved }) => {
  const sheet = useRef(null);
  const { user, setUser } = useAuth();
  const { errors, isBusy, clearError, submit } = useForm();
  const [norma, setNorma] = useState(String(user.norma / 1000));
  const [hasCalculator, setHasCalculator] = useState(false);
  const value = parseDecimal(norma);

  const change = text => {
    setNorma(text);
    clearError('norma');
  };
  const step = direction => {
    const next = Math.round(((value || 0) + direction * STEP) * 100) / 100;
    change(String(Math.min(Math.max(next, MIN_NORMA), MAX_NORMA)));
  };

  const save = () =>
    submit({ norma: checkRange(value, MIN_NORMA, MAX_NORMA) }, async () => {
      const answer = await updateNorma(Math.round(value * 1000));
      setUser(answer.user);
      onSaved?.();
      sheet.current?.close();
    });

  return (
    <AppModal ref={sheet} title="Daily norma" onClose={onClose}>
      <View style={{ gap: 20 }}>
        <Counter
          value={formatLiters((value || 0) * 1000)}
          step="0.1 L"
          onStep={step}
        />
        <Chips
          options={PRESETS}
          value={value}
          onChange={preset => change(String(preset))}
        />
        <Field
          label="Own value, L"
          value={norma}
          error={errors.norma}
          keyboardType="decimal-pad"
          maxLength={5}
          onChangeText={change}
        />
        <TextButton
          title={
            hasCalculator
              ? 'Hide the calculator'
              : 'Not sure? Calculate by weight'
          }
          onPress={() => setHasCalculator(!hasCalculator)}
          style={{ marginVertical: -8 }}
        />
        {hasCalculator && (
          <Calculator onUse={result => change(String(result))} />
        )}
        <ErrorText>{errors.form}</ErrorText>
        <Button title="Save" isBusy={isBusy} onPress={save} />
      </View>
    </AppModal>
  );
};
