import { Pressable, View } from 'react-native';
import { useTheme } from '../context/theme-context';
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
            hitSlop={8}
            onPress={() => onChange(option.value)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
          >
            <View
              style={{
                width: 16,
                height: 16,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderRadius: 8,
                borderColor: colors.accent,
              }}
            >
              {isChecked && (
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: colors.accent,
                  }}
                />
              )}
            </View>
            <AppText>{option.label}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
};
