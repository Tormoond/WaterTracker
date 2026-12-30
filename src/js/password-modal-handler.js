import { updateUser } from './api';
import { clearErrors, handleSubmit, validatePassword } from './form';
import { closeModal, getModal } from './modal';
import { notify } from './notification';

const modalRef = getModal('password');

if (modalRef) {
  const formRef = modalRef.querySelector('.js-password-form');
  const { oldPassword, newPassword, repeatPassword } = formRef.elements;

  modalRef.addEventListener('modal:open', () => {
    formRef.reset();
    clearErrors(formRef);
  });

  handleSubmit(formRef, {
    validate: () => ({
      oldPassword: oldPassword.value ? '' : 'Enter your current password',
      newPassword: validatePassword(newPassword.value),
      repeatPassword:
        repeatPassword.value === newPassword.value
          ? ''
          : 'Passwords do not match',
    }),
    submit: async () => {
      await updateUser({
        oldPassword: oldPassword.value,
        newPassword: newPassword.value,
      });
      closeModal('password');
      notify('Password changed');
    },
  });
}
