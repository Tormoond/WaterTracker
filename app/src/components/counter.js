import { View } from 'react-native';
import { useStyles } from '../context/theme-context';
import { tick } from '../helpers/haptics';
import { RADIUS } from '../theme';
import { AppText } from './app-text';
import { PressableScale } from './pressable-scale';
import { Icon } from './svg';

const createStyles = colors => ({
  counter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  step: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.full,
    backgroundColor: colors.border,
  },
  value: {
    flexShrink: 1,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
});

// Кнопки «−» і «+» довкола великого значення. onStep отримує -1 або 1,
// step — підпис кроку для програм читання екрана: «50 ml»
export const Counter = ({ value, step, onStep }) => {
  const styles = useStyles(createStyles);
  const renderButton = (icon, label, direction) => (
    <PressableScale
      role="button"
      aria-label={label}
      onPress={() => {
        tick();
        onStep(direction);
      }}
      style={styles.step}
    >
      <Icon name={icon} color="actionStrong" />
    </PressableScale>
  );
  return (
    <View style={styles.counter}>
      {renderButton('minus', `Less by ${step}`, -1)}
      <AppText
        size={40}
        line={48}
        weight={700}
        aria-live="polite"
        style={styles.value}
      >
        {value}
      </AppText>
      {renderButton('plus', `More by ${step}`, 1)}
    </View>
  );
};
