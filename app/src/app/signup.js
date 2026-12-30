import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { AppText } from '../components/app-text';
import { Button } from '../components/button';
import { EmailField, ErrorText, PasswordField } from '../components/field';
import { FormLink, GuestHero, GuestScreen } from '../components/guest-screen';
import { useAuth } from '../context/auth-context';
import { useForm } from '../helpers/use-form';
import { usePrivacy } from '../helpers/use-privacy';
import { checkEmail, checkPassword, checkRepeat } from '../helpers/validate';

export default function SignUpScreen() {
  const { signUp } = useAuth();
  const openPrivacy = usePrivacy();
  const { errors, isBusy, clearError, submit } = useForm();
  const passwordRef = useRef(null);
  const repeatRef = useRef(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');

  const change = (field, setValue) => text => {
    setValue(text);
    clearError(field);
  };
  const goTo = ref => ({
    returnKeyType: 'next',
    submitBehavior: 'submit',
    onSubmitEditing: () => ref.current?.focus(),
  });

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
    <GuestScreen onBack={() => router.dismissTo('/')}>
      <View style={{ gap: 20 }}>
        <AppText size={34} line={40} weight={700} role="heading">
          Sign up
        </AppText>
        <EmailField
          label="Email"
          value={email}
          error={errors.email}
          onChangeText={change('email', setEmail)}
          {...goTo(passwordRef)}
        />
        <PasswordField
          ref={passwordRef}
          label="Password"
          placeholder="At least 8 characters"
          value={password}
          error={errors.password}
          autoComplete="new-password"
          onChangeText={change('password', setPassword)}
          {...goTo(repeatRef)}
        />
        <PasswordField
          ref={repeatRef}
          label="Repeat password"
          value={repeat}
          error={errors.repeat}
          autoComplete="new-password"
          returnKeyType="go"
          onSubmitEditing={send}
          onChangeText={change('repeat', setRepeat)}
        />
        <ErrorText>{errors.form}</ErrorText>
        <Button title="Sign up" isBusy={isBusy} onPress={send} />
        <FormLink
          text="By signing up you accept the"
          action="Privacy policy"
          onPress={openPrivacy}
        />
        <FormLink
          text="Already have an account?"
          action="Sign in"
          onPress={() => router.replace('/signin')}
        />
      </View>
      <GuestHero width={200} isGround />
    </GuestScreen>
  );
}
