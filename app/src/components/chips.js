import { View } from 'react-native';
import { useStyles } from '../context/theme-context';
import { tick } from '../helpers/haptics';
import { RADIUS, TAP } from '../theme';
import { AppText } from './app-text';
import { PressableScale } from './pressable-scale';

const createStyles = colors => ({
  row: { flexDirection: 'row', gap: 8 },
  chip: {
    flex: 1,
    minHeight: TAP,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderRadius: RADIUS.full,
    backgroundColor: colors.border,
  },
  chosen: { backgroundColor: colors.action },
});

// Готові значення в один ряд. options: [{ value, label }]
export const Chips = ({ options, value, onChange }) => {
  const styles = useStyles(createStyles);
  return (
    <View style={styles.row}>
      {options.map(option => {
        const isChosen = option.value === value;
        return (
          <PressableScale
            key={option.value}
            role="button"
            aria-label={option.label}
            aria-pressed={isChosen}
            onPress={() => {
              tick();
              onChange(option.value);
            }}
            style={[styles.chip, isChosen && styles.chosen]}
          >
            <AppText
              size={15}
              weight={500}
              color={isChosen ? 'background' : 'actionStrong'}
              numberOfLines={1}
            >
              {option.label}
            </AppText>
          </PressableScale>
        );
      })}
    </View>
  );
};
