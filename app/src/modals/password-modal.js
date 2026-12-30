import { useRef, useState } from 'react';
import { View } from 'react-native';
import { updateUser } from '../api';
import { AppModal } from '../components/app-modal';
import { Button } from '../components/button';
import { ErrorText, PasswordField } from '../components/field';
import { useAuth } from '../context/auth-context';
import { useToast } from '../context/toast-context';
import { useForm } from '../helpers/use-form';
import { checkPassword, checkRepeat } from '../helpers/validate';

export const PasswordModal = ({ onClose }) => {
  const sheet = useRef(null);
  const newRef = useRef(null);
  const repeatRef = useRef(null);
  const { setUser } = useAuth();
  const showToast = useToast();
  const { errors, isBusy, clearError, submit } = useForm();
  const [values, setValues] = useState({
    oldPassword: '',
    newPassword: '',
    repeatPassword: '',
  });

  const bind = field => ({
    value: values[field],
    error: errors[field],
    onChangeText: text => {
      setValues(current => ({ ...current, [field]: text }));
      clearError(field);
    },
  });
  const goTo = ref => ({
    returnKeyType: 'next',
    submitBehavior: 'submit',
    onSubmitEditing: () => ref.current?.focus(),
  });

  const save = () => {
    const { oldPassword, newPassword, repeatPassword } = values;
    submit(
      {
        oldPassword: oldPassword ? '' : 'Enter your current password',
        newPassword: checkPassword(newPassword),
        repeatPassword: checkRepeat(repeatPassword, newPassword),
      },
      async () => {
        const answer = await updateUser({ oldPassword, newPassword });
        setUser(answer.user);
        showToast('Password changed');
        sheet.current?.close();
      }
    );
  };

  return (
    <AppModal ref={sheet} title="Change password" onClose={onClose}>
      <View style={{ gap: 20 }}>
        <PasswordField
          label="Current password"
          autoComplete="current-password"
          {...goTo(newRef)}
          {...bind('oldPassword')}
        />
        <PasswordField
          ref={newRef}
          label="New password"
          autoComplete="new-password"
          {...goTo(repeatRef)}
          {...bind('newPassword')}
        />
        <PasswordField
          ref={repeatRef}
          label="Repeat new password"
          autoComplete="new-password"
          returnKeyType="done"
          onSubmitEditing={save}
          {...bind('repeatPassword')}
        />
        <ErrorText>{errors.form}</ErrorText>
        <Button title="Save" isBusy={isBusy} onPress={save} />
      </View>
    </AppModal>
  );
};
