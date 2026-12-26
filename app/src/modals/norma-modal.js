import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { updateNorma } from '../api';
import { AppModal } from '../components/app-modal';
import { AppText } from '../components/app-text';
import { Button, TextButton } from '../components/button';
import { Counter } from '../components/counter';
import { ErrorText, Field } from '../components/field';
import { RadioGroup } from '../components/radio-group';
import { useAuth } from '../context/auth-context';
import { useStyles } from '../context/theme-context';
import { formatLiters } from '../helpers/format';
import { useForm } from '../helpers/use-form';
import { checkRange, parseDecimal } from '../helpers/validate';
import { RADIUS } from '../theme';

// Усе в літрах
const MIN_NORMA = 0.1;
const MAX_NORMA = 15;
const STEP = 0.1;
const PRESETS = [1.5, 2, 2.5, 3];

// V = M * weight + T * hours
const RATES = {
  woman: { weight: 0.03, hours: 0.4 },
  man: { weight: 0.04, hours: 0.6 },
};
const BOLD = { size: 18, weight: 500 };

const createStyles = colors => ({
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  preset: {
    minWidth: 58,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 20,
    borderColor: colors.accentSoft,
  },
  chosen: { borderColor: colors.accent, backgroundColor: colors.accent },
  calculator: {
    gap: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: RADIUS,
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
        label="Your weight in kilograms:"
        value={weight}
        placeholder="0"
        error={errors.weight}
        keyboardType="decimal-pad"
        onChangeText={setWeight}
      />
      <Field
        label="The time of active participation in sports or other activities with a high physical load in hours:"
        value={hours}
        placeholder="0"
        error={errors.hours}
        keyboardType="decimal-pad"
        onChangeText={setHours}
      />
      <AppText size={12} line={16} color="note">
        {`${rate.weight} L for each kilogram and ${rate.hours} L for each hour of activity`}
      </AppText>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <AppText style={{ flex: 1 }}>
          The required amount of water in liters per day:
        </AppText>
        <AppText {...BOLD} weight={700} color="accent">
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
  const styles = useStyles(createStyles);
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
      onSaved();
    });

  return (
    <AppModal title="My daily norma" onClose={onClose}>
      <View style={{ gap: 20 }}>
        <View>
          <AppText {...BOLD}>
            How much water do you want to drink a day?
          </AppText>
          <Counter
            value={formatLiters((value || 0) * 1000)}
            step="0.1 L"
            onStep={step}
          />
        </View>
        <View style={styles.presets}>
          {PRESETS.map(preset => {
            const isChosen = preset === value;
            const label = formatLiters(preset * 1000);
            return (
              <Pressable
                key={preset}
                role="button"
                aria-label={label}
                aria-pressed={isChosen}
                onPress={() => change(String(preset))}
                style={[styles.preset, isChosen && styles.chosen]}
              >
                <AppText color={isChosen ? 'background' : 'accent'}>
                  {label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
        <Field
          label="Or enter your own value in liters:"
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
