import { ActivityIndicator, Pressable } from 'react-native';
import { useStyles, useTheme } from '../context/theme-context';
import { RADIUS } from '../theme';
import { AppText } from './app-text';
import { Icon } from './svg';

const createStyles = colors => ({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: RADIUS,
    backgroundColor: colors.accent,
    boxShadow: colors.shadowButton,
  },
  danger: { backgroundColor: colors.danger },
  secondary: { backgroundColor: colors.border, boxShadow: 'none' },
  pressed: { opacity: 0.85, boxShadow: 'none' },
});

// kind: 'primary' | 'danger' | 'secondary'
export const Button = ({
  title,
  onPress,
  icon,
  kind = 'primary',
  isBusy = false,
  style,
}) => {
  const styles = useStyles(createStyles);
  const { colors } = useTheme();
  const color = kind === 'secondary' ? 'accent' : 'background';
  return (
    <Pressable
      role="button"
      aria-label={title}
      aria-busy={isBusy}
      disabled={isBusy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        styles[kind],
        pressed && styles.pressed,
        style,
      ]}
    >
      {isBusy ? (
        <ActivityIndicator color={colors[color]} />
      ) : (
        <>
          {icon && <Icon name={icon} color={color} />}
          <AppText weight={500} color={color}>
            {title}
          </AppText>
        </>
      )}
    </Pressable>
  );
};

export const TextButton = ({
  title,
  onPress,
  icon,
  weight = 400,
  disabled = false,
  style,
}) => (
  <Pressable
    role="button"
    aria-label={title}
    hitSlop={10}
    disabled={disabled}
    onPress={onPress}
    style={({ pressed }) => [
      {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: 8,
        opacity: pressed ? 0.6 : 1,
      },
      style,
    ]}
  >
    {icon && <Icon name={icon} size={20} />}
    <AppText weight={weight} color={disabled ? 'note' : 'accent'}>
      {title}
    </AppText>
  </Pressable>
);

export const IconButton = ({ name, label, onPress, size, color, disabled }) => (
  <Pressable
    role="button"
    aria-label={label}
    hitSlop={8}
    disabled={disabled}
    onPress={onPress}
    style={({ pressed }) => ({
      minWidth: 28,
      minHeight: 28,
      alignItems: 'center',
      justifyContent: 'center',
      opacity: disabled ? 0.3 : pressed ? 0.6 : 1,
    })}
  >
    <Icon name={name} size={size} color={color} />
  </Pressable>
);
