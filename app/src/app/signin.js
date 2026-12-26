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
import { checkEmail } from '../helpers/validate';

const LABEL = { size: 18 };

export default function SignInScreen() {
  const { signIn } = useAuth();
  const { errors, isBusy, clearError, submit } = useForm();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const change = (field, setValue) => text => {
    setValue(text);
    clearError(field);
  };

  const send = () =>
    submit(
      {
        email: checkEmail(email),
        password: password ? '' : 'Enter your password',
      },
      () => signIn({ email, password })
    );

  return (
    <GuestScreen>
      <View style={{ gap: 16 }}>
        <AppText size={26} line={32} weight={500} role="heading">
          Sign In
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
          autoComplete="current-password"
          onChangeText={change('password', setPassword)}
          returnKeyType="go"
          onSubmitEditing={send}
        />
        <TextButton
          title="Forgot password?"
          onPress={() => router.navigate('/reset')}
        />
        <ErrorText>{errors.form}</ErrorText>
        <Button title="Sign In" isBusy={isBusy} onPress={send} />
        <TextButton title="Sign up" onPress={() => router.replace('/signup')} />
      </View>
      <View style={{ alignItems: 'center', marginTop: 'auto' }} aria-hidden>
        <Bottle width={218} />
      </View>
    </GuestScreen>
  );
}
