import { Pressable, View } from 'react-native';
import { useTheme } from '../context/theme-context';
import { TAP } from '../theme';
import { AppText } from './app-text';

// options: [{ value, label }]
export const RadioGroup = ({ options, value, onChange }) => {
  const { colors } = useTheme();
  return (
    <View role="radiogroup" style={{ flexDirection: 'row', gap: 24 }}>
      {options.map(option => {
        const isChecked = option.value === value;
        return (
          <Pressable
            key={option.value}
            role="radio"
            aria-checked={isChecked}
            aria-label={option.label}
            onPress={() => onChange(option.value)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              minHeight: TAP,
            }}
          >
            <View
              style={{
                width: 20,
                height: 20,
                borderWidth: isChecked ? 6 : 1.5,
                borderRadius: 10,
                borderColor: isChecked ? colors.action : colors.note,
              }}
            />
            <AppText>{option.label}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
};
