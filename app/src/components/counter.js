import { Pressable, View } from 'react-native';
import { useStyles } from '../context/theme-context';
import { AppText } from './app-text';
import { Icon } from './svg';

const createStyles = colors => ({
  counter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  step: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 22,
    borderColor: colors.accentSoft,
    backgroundColor: colors.background,
  },
  value: {
    minWidth: 92,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 40,
    textAlign: 'center',
    overflow: 'hidden',
    backgroundColor: colors.border,
  },
});

// Кнопки «−» і «+» довкола значення. onStep отримує -1 або 1,
// step — підпис кроку для програм читання екрана: «50 ml»
export const Counter = ({ value, step, onStep }) => {
  const styles = useStyles(createStyles);
  const renderButton = (icon, label, direction) => (
    <Pressable
      role="button"
      aria-label={label}
      onPress={() => onStep(direction)}
      style={({ pressed }) => [styles.step, pressed && { opacity: 0.6 }]}
    >
      <Icon name={icon} />
    </Pressable>
  );
  return (
    <View style={styles.counter}>
      {renderButton('minus', `Less by ${step}`, -1)}
      <AppText size={18} weight={700} color="accent" style={styles.value}>
        {value}
      </AppText>
      {renderButton('plus', `More by ${step}`, 1)}
    </View>
  );
};
