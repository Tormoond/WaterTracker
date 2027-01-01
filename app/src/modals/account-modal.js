import { useRef, useState } from 'react';
import { View } from 'react-native';
import { AppModal } from '../components/app-modal';
import { AppText } from '../components/app-text';
import { Button } from '../components/button';
import { ErrorText, PasswordField } from '../components/field';
import { useAuth } from '../context/auth-context';
import { useToast } from '../context/toast-context';
import { useForm } from '../helpers/use-form';

// Видалення акаунта. Пароль просимо, щоб цього не зробив хтось інший
export const AccountModal = ({ onClose }) => {
  const sheet = useRef(null);
  const { deleteAccount } = useAuth();
  const showToast = useToast();
  const { errors, isBusy, clearError, submit } = useForm();
  const [password, setPassword] = useState('');

  const confirm = () =>
    submit({ password: password ? '' : 'Enter your password' }, async () => {
      await deleteAccount(password); // далі застосунок сам іде на перший екран
      showToast('Account deleted');
    });

  return (
    <AppModal ref={sheet} title="Delete account" onClose={onClose}>
      <View style={{ gap: 12 }}>
        <AppText style={{ marginBottom: 8 }}>
          Your profile and all water records will be deleted forever. This
          cannot be undone.
        </AppText>
        <PasswordField
          label="Your password"
          autoComplete="current-password"
          value={password}
          error={errors.password}
          returnKeyType="done"
          onChangeText={text => {
            setPassword(text);
            clearError('password');
          }}
          style={{ marginBottom: 8 }}
        />
        <ErrorText>{errors.form}</ErrorText>
        <Button
          title="Delete account"
          kind="danger"
          isBusy={isBusy}
          onPress={confirm}
        />
        <Button
          title="Cancel"
          kind="secondary"
          onPress={() => sheet.current.close()}
        />
      </View>
    </AppModal>
  );
};
