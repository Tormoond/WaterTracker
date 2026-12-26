import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { AppText } from '../components/app-text';
import { Button, TextButton } from '../components/button';
import { EmailField, ErrorText, PasswordField } from '../components/field';
import { GuestScreen } from '../components/guest-screen';
import { Bottle } from '../components/svg';
import { useAuth } from '../context/auth-context';
import { useForm } from '../helpers/use-form';
import { checkEmail, checkPassword, checkRepeat } from '../helpers/validate';

const LABEL = { size: 18 };

export default function SignUpScreen() {
  const { signUp } = useAuth();
  const { errors, isBusy, clearError, submit } = useForm();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');

  const change = (field, setValue) => text => {
    setValue(text);
    clearError(field);
  };

  const send = () =>
    submit(
      {
        email: checkEmail(email),
        password: checkPassword(password),
        repeat: checkRepeat(repeat, password),
      },
      () => signUp({ email, password })
    );

  return (
    <GuestScreen>
      <View style={{ gap: 16 }}>
        <AppText size={26} line={32} weight={500} role="heading">
          Sign Up
        </AppText>
        <EmailField
          label="Enter your email"
          labelProps={LABEL}
          value={email}
          error={errors.email}
          onChangeText={change('email', setEmail)}
        />
        <PasswordField
          label="Enter your password"
          labelProps={LABEL}
          value={password}
          error={errors.password}
          autoComplete="new-password"
          onChangeText={change('password', setPassword)}
        />
        <PasswordField
          label="Repeat password"
          labelProps={LABEL}
          placeholder="Repeat password"
          value={repeat}
          error={errors.repeat}
          autoComplete="new-password"
          returnKeyType="go"
          onSubmitEditing={send}
          onChangeText={change('repeat', setRepeat)}
        />
        <ErrorText>{errors.form}</ErrorText>
        <Button title="Sign Up" isBusy={isBusy} onPress={send} />
        <TextButton title="Sign in" onPress={() => router.replace('/signin')} />
      </View>
      <View style={{ alignItems: 'center', marginTop: 'auto' }} aria-hidden>
        <Bottle width={218} />
      </View>
    </GuestScreen>
  );
}
