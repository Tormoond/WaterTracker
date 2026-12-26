import { useState } from 'react';
import { Platform, TextInput, View } from 'react-native';
import { useStyles, useTheme } from '../context/theme-context';
import { AppText } from './app-text';
import { IconButton } from './button';

const createStyles = colors => ({
  input: {
    minHeight: 44,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 6,
    fontFamily: 'Roboto_400Regular',
    fontSize: 16,
    color: colors.accent,
    backgroundColor: colors.background,
    // рамку браузера прибираємо: у нас своя
    ...(Platform.OS === 'web' && { outlineStyle: 'none' }),
  },
  secure: { paddingRight: 44 },
  focused: { borderColor: colors.accent },
  invalid: { borderColor: colors.danger, color: colors.danger },
  eye: { position: 'absolute', top: 8, right: 8 },
});

export const ErrorText = ({ children, style }) =>
  children ? (
    <AppText size={14} color="danger" role="alert" style={style}>
      {children}
    </AppText>
  ) : null;

// labelProps — розмір і товщина підпису: у макеті вони різні
export const Field = ({
  label,
  labelProps,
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
      <AppText {...labelProps}>{label}</AppText>
      <View>
        <TextInput
          aria-label={label}
          placeholderTextColor={colors.muted}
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
              size={18}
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
    placeholder="E-mail"
    keyboardType="email-address"
    autoCapitalize="none"
    autoCorrect={false}
    autoComplete="email"
    {...props}
  />
);

export const PasswordField = props => (
  <Field
    isSecure
    placeholder="Password"
    autoCapitalize="none"
    autoCorrect={false}
    {...props}
  />
);
