import { AppModal } from '../components/app-modal';
import { AppText } from '../components/app-text';
import { Button } from '../components/button';
import { ErrorText } from '../components/field';
import { useForm } from '../helpers/use-form';

// Для видалення запису й виходу
export const ConfirmModal = ({ title, text, action, onConfirm, onClose }) => {
  const { errors, isBusy, submit } = useForm();
  return (
    <AppModal title={title} onClose={onClose}>
      <AppText size={18} weight={500}>
        {text}
      </AppText>
      <ErrorText style={{ marginTop: 12 }}>{errors.form}</ErrorText>
      <Button
        title={action}
        kind="danger"
        isBusy={isBusy}
        onPress={() => submit({}, onConfirm)}
        style={{ marginTop: 24 }}
      />
      <Button
        title="Cancel"
        kind="secondary"
        onPress={onClose}
        style={{ marginTop: 16 }}
      />
    </AppModal>
  );
};
