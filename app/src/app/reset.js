import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { requestReset } from '../api';
import { AppText } from '../components/app-text';
import { Button, TextButton } from '../components/button';
import {
  EmailField,
  ErrorText,
  Field,
  PasswordField,
} from '../components/field';
import { FormLink, GuestHero, GuestScreen } from '../components/guest-screen';
import { useAuth } from '../context/auth-context';
import { useForm } from '../helpers/use-form';
import {
  checkCode,
  checkEmail,
  checkPassword,
  checkRepeat,
} from '../helpers/validate';

const CODE_LENGTH = 6;
const RESEND_PAUSE = 60 * 1000; // частіше сервер листів не надсилає

// Крок 1: пошта, на яку надіслати код
const EmailStep = ({ email, setEmail, onSent }) => {
  const { errors, isBusy, clearError, submit } = useForm();
  const send = () =>
    submit({ email: checkEmail(email) }, async () => {
      await requestReset(email.trim());
      onSent();
    });

  return (
    <>
      <AppText>
        We will send a code to your email. Enter it to set a new password.
      </AppText>
      <EmailField
        label="Email"
        value={email}
        error={errors.email}
        returnKeyType="send"
        onSubmitEditing={send}
        onChangeText={text => {
          setEmail(text);
          clearError('email');
        }}
      />
      <ErrorText>{errors.form}</ErrorText>
      <Button title="Send code" isBusy={isBusy} onPress={send} />
      <FormLink
        text="Remember it?"
        action="Sign in"
        onPress={() => router.dismissTo('/signin')}
      />
    </>
  );
};

const ResendButton = ({ email }) => {
  const { errors, isBusy, submit } = useForm();
  const [endsAt, setEndsAt] = useState(() => Date.now() + RESEND_PAUSE);
  const [now, setNow] = useState(() => Date.now());
  const left = Math.ceil((endsAt - now) / 1000);
  const isPaused = left > 0;

  useEffect(() => {
    if (!isPaused) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [isPaused]);

  const send = () =>
    submit({}, async () => {
      await requestReset(email);
      setNow(Date.now());
      setEndsAt(Date.now() + RESEND_PAUSE);
    });

  return (
    <>
      <ErrorText>{errors.form}</ErrorText>
      <TextButton
        title={isPaused ? `Send a new code in ${left} s` : 'Send a new code'}
        disabled={isPaused || isBusy}
        onPress={send}
      />
    </>
  );
};

// Крок 2: код із листа й новий пароль
const CodeStep = ({ email, onBack }) => {
  const { resetPassword } = useAuth();
  const { errors, isBusy, clearError, submit } = useForm();
  const passwordRef = useRef(null);
  const repeatRef = useRef(null);
  const [values, setValues] = useState({ code: '', password: '', repeat: '' });

  const bind = field => ({
    value: values[field],
    error: errors[field],
    onChangeText: text => {
      setValues(current => ({ ...current, [field]: text }));
      clearError(field);
      // код уведено повністю — далі пароль
      if (field === 'code' && text.length === CODE_LENGTH) {
        passwordRef.current?.focus();
      }
    },
  });

  const save = () =>
    submit(
      {
        code: checkCode(values.code),
        password: checkPassword(values.password),
        repeat: checkRepeat(values.repeat, values.password),
      },
      () =>
        resetPassword({ email, code: values.code, password: values.password })
    );

  return (
    <>
      <AppText>
        {'If '}
        <AppText weight={700}>{email}</AppText>
        {' is registered, a 6-digit code is on its way there. ' +
          'It works for 15 minutes. Check the spam folder too.'}
      </AppText>
      <Field
        label="Code from the email"
        placeholder="000000"
        keyboardType="number-pad"
        maxLength={CODE_LENGTH}
        autoComplete="one-time-code"
        {...bind('code')}
      />
      <PasswordField
        ref={passwordRef}
        label="New password"
        placeholder="At least 8 characters"
        autoComplete="new-password"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => repeatRef.current?.focus()}
        {...bind('password')}
      />
      <PasswordField
        ref={repeatRef}
        label="Repeat new password"
        autoComplete="new-password"
        returnKeyType="go"
        onSubmitEditing={save}
        {...bind('repeat')}
      />
      <ErrorText>{errors.form}</ErrorText>
      <Button title="Save" isBusy={isBusy} onPress={save} />
      <ResendButton email={email} />
      <TextButton title="Use another email" onPress={onBack} />
    </>
  );
};

export default function ResetScreen() {
  const [email, setEmail] = useState('');
  const [isSent, setIsSent] = useState(false);
  return (
    <GuestScreen onBack={() => router.dismissTo('/signin')}>
      <View style={{ gap: 20 }}>
        <AppText size={34} line={40} weight={700} role="heading">
          Password reset
        </AppText>
        {isSent ? (
          <CodeStep email={email.trim()} onBack={() => setIsSent(false)} />
        ) : (
          <EmailStep
            email={email}
            setEmail={setEmail}
            onSent={() => setIsSent(true)}
          />
        )}
      </View>
      <GuestHero width={200} isGround />
    </GuestScreen>
  );
}
