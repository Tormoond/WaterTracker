import { useRef } from 'react';
import { View } from 'react-native';
import { AppModal } from '../components/app-modal';
import { AppText } from '../components/app-text';
import { Button } from '../components/button';
import { ErrorText } from '../components/field';
import { useForm } from '../helpers/use-form';

// Для видалення запису, зменшення води й виходу
export const ConfirmModal = ({ title, text, action, onConfirm, onClose }) => {
  const sheet = useRef(null);
  const { errors, isBusy, submit } = useForm();
  const confirm = () =>
    submit({}, async () => {
      await onConfirm();
      sheet.current?.close(); // після виходу вікна вже немає
    });
  return (
    <AppModal ref={sheet} title={title} onClose={onClose}>
      <View style={{ gap: 12 }}>
        <AppText style={{ marginBottom: 8 }}>{text}</AppText>
        <ErrorText>{errors.form}</ErrorText>
        <Button
          title={action}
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
