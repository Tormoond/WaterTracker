import { useState } from 'react';
import { Platform, TextInput, View } from 'react-native';
import { useStyles, useTheme } from '../context/theme-context';
import { CURVE, RADIUS, TAP } from '../theme';
import { AppText } from './app-text';
import { IconButton } from './button';

const createStyles = colors => ({
  input: {
    minHeight: 50,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: RADIUS.control,
    ...CURVE,
    fontFamily: 'Roboto_400Regular',
    fontSize: 16,
    color: colors.main,
    backgroundColor: colors.background,
    // рамку браузера прибираємо: у нас своя
    ...(Platform.OS === 'web' && { outlineStyle: 'none' }),
  },
  secure: { paddingRight: TAP + 4 },
  focused: { borderColor: colors.accent },
  invalid: { borderColor: colors.danger },
  eye: { position: 'absolute', top: 3, right: 3 },
});

export const ErrorText = ({ children, style }) =>
  children ? (
    <AppText size={14} color="danger" role="alert" style={style}>
      {children}
    </AppText>
  ) : null;

// ref отримує саме поле: щоб перейти до нього кнопкою «Далі» на клавіатурі
export const Field = ({
  ref,
  label,
  error,
  isSecure = false,
  style,
  ...props
}) => {
  const styles = useStyles(createStyles);
  const { colors, name } = useTheme();
  const [isFocused, setIsFocused] = useState(false);
  const [isHidden, setIsHidden] = useState(isSecure);

  return (
    <View style={[{ gap: 8 }, style]}>
      <AppText size={15} weight={500}>
        {label}
      </AppText>
      <View>
        <TextInput
          ref={ref}
          aria-label={label}
          placeholderTextColor={colors.note}
          keyboardAppearance={name}
          maxFontSizeMultiplier={1.3}
          secureTextEntry={isHidden}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          style={[
            styles.input,
            isSecure && styles.secure,
            isFocused && styles.focused,
            error && styles.invalid,
          ]}
          {...props}
        />
        {isSecure && (
          <View style={styles.eye}>
            <IconButton
              name={isHidden ? 'eye-slash' : 'eye'}
              label={isHidden ? 'Show password' : 'Hide password'}
              onPress={() => setIsHidden(!isHidden)}
            />
          </View>
        )}
      </View>
      <ErrorText style={{ marginTop: -4 }}>{error}</ErrorText>
    </View>
  );
};

export const EmailField = props => (
  <Field
    placeholder="name@example.com"
    keyboardType="email-address"
    autoCapitalize="none"
    autoCorrect={false}
    autoComplete="email"
    {...props}
  />
);

export const PasswordField = props => (
  <Field isSecure autoCapitalize="none" autoCorrect={false} {...props} />
);
