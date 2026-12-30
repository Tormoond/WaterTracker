import { ActivityIndicator, Pressable } from 'react-native';
import { useStyles, useTheme } from '../context/theme-context';
import { CURVE, RADIUS, TAP } from '../theme';
import { AppText } from './app-text';
import { PressableScale } from './pressable-scale';
import { Icon } from './svg';

const createStyles = colors => ({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 50,
    paddingHorizontal: 16,
    borderRadius: RADIUS.control,
    ...CURVE,
  },
  primary: { backgroundColor: colors.action },
  danger: { backgroundColor: colors.danger },
  secondary: { backgroundColor: colors.border },
});

// kind: 'primary' | 'danger' | 'secondary'
export const Button = ({
  title,
  label = title,
  onPress,
  icon,
  kind = 'primary',
  isBusy = false,
  disabled = false,
  style,
}) => {
  const styles = useStyles(createStyles);
  const { colors } = useTheme();
  const color = kind === 'secondary' ? 'actionStrong' : 'background';
  return (
    <PressableScale
      role="button"
      aria-label={label}
      aria-busy={isBusy}
      disabled={isBusy || disabled}
      onPress={onPress}
      style={[styles.button, styles[kind], style]}
    >
      {isBusy ? (
        <ActivityIndicator color={colors[color]} />
      ) : (
        <>
          {icon && <Icon name={icon} size={20} color={color} />}
          <AppText weight={500} color={color} numberOfLines={1}>
            {title}
          </AppText>
        </>
      )}
    </PressableScale>
  );
};

export const TextButton = ({
  title,
  label = title,
  onPress,
  icon,
  weight = 500,
  disabled = false,
  style,
}) => (
  <Pressable
    role="button"
    aria-label={label}
    disabled={disabled}
    onPress={onPress}
    style={({ pressed }) => [
      {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: 8,
        minHeight: TAP,
        opacity: pressed ? 0.5 : 1,
      },
      style,
    ]}
  >
    {icon && <Icon name={icon} size={20} color="action" />}
    <AppText weight={weight} color={disabled ? 'note' : 'action'}>
      {title}
    </AppText>
  </Pressable>
);

export const IconButton = ({
  name,
  label,
  onPress,
  size = 22,
  color = 'action',
  disabled,
  style,
}) => (
  <Pressable
    role="button"
    aria-label={label}
    disabled={disabled}
    onPress={onPress}
    style={({ pressed }) => [
      {
        width: TAP,
        height: TAP,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.3 : pressed ? 0.5 : 1,
      },
      style,
    ]}
  >
    <Icon name={name} size={size} color={color} />
  </Pressable>
);
