import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { AppText } from '../components/app-text';
import { Button, TextButton } from '../components/button';
import { EmailField, ErrorText, PasswordField } from '../components/field';
import { FormLink, GuestScreen } from '../components/guest-screen';
import { Bottle } from '../components/svg';
import { useAuth } from '../context/auth-context';
import { useForm } from '../helpers/use-form';
import { checkEmail } from '../helpers/validate';

export default function SignInScreen() {
  const { signIn } = useAuth();
  const { errors, isBusy, clearError, submit } = useForm();
  const passwordRef = useRef(null);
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
    <GuestScreen onBack={() => router.dismissTo('/')}>
      <View style={{ gap: 20 }}>
        <AppText size={28} line={34} weight={700} role="heading">
          Sign in
        </AppText>
        <EmailField
          label="Email"
          value={email}
          error={errors.email}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
          onChangeText={change('email', setEmail)}
        />
        <View>
          <PasswordField
            ref={passwordRef}
            label="Password"
            value={password}
            error={errors.password}
            autoComplete="current-password"
            returnKeyType="go"
            onSubmitEditing={send}
            onChangeText={change('password', setPassword)}
          />
          <TextButton
            title="Forgot password?"
            onPress={() => router.navigate('/reset')}
          />
        </View>
        <ErrorText>{errors.form}</ErrorText>
        <Button title="Sign in" isBusy={isBusy} onPress={send} />
        <FormLink
          text="New here?"
          action="Sign up"
          onPress={() => router.replace('/signup')}
        />
      </View>
      <View style={{ alignItems: 'center', marginTop: 'auto' }} aria-hidden>
        <Bottle width={218} />
      </View>
    </GuestScreen>
  );
}
