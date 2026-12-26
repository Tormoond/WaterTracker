import { getCurrentUser, updateUser } from './api';
import { renderAvatar } from './avatar';
import { emit, USER_CHANGED } from './events';
import {
  clearErrors,
  handleSubmit,
  setError,
  validateEmail,
  validatePassword,
} from './form';
import { closeModal, getModal } from './modal';
import { notify, notifyError } from './notification';
import { resizePhoto } from './resize-photo';

const modalRef = getModal('setting');

if (modalRef) {
  const formRef = modalRef.querySelector('.js-setting-form');
  const avatarRef = modalRef.querySelector('.js-setting-avatar');
  const photoRef = modalRef.querySelector('.js-setting-photo');
  const { name, email, gender, oldPassword, newPassword, repeatPassword } =
    formRef.elements;
  let avatar = null;

  modalRef.addEventListener('modal:open', async () => {
    formRef.reset();
    clearErrors(formRef);
    const user = await getCurrentUser().catch(notifyError);
    if (!user) return;
    avatar = user.avatar;
    name.value = user.name;
    email.value = user.email;
    gender.value = user.gender;
    renderAvatar(avatarRef, user);
  });

  photoRef.addEventListener('change', async () => {
    const [file] = photoRef.files;
    photoRef.value = ''; // щоб той самий файл можна було вибрати ще раз
    if (!file) return;
    setError(formRef, 'avatar');
    try {
      avatar = await resizePhoto(file);
      renderAvatar(avatarRef, { name: name.value, avatar });
    } catch {
      setError(formRef, 'avatar', 'This file is not an image we can open');
    }
  });

  handleSubmit(formRef, {
    validate: () => {
      const errors = {
        name: name.value.trim() ? '' : 'Enter your name',
        email: validateEmail(email.value),
      };
      // Пароль міняємо, лише якщо заповнено хоч одне з полів
      if (oldPassword.value || newPassword.value || repeatPassword.value) {
        errors.oldPassword = oldPassword.value
          ? ''
          : 'Enter your outdated password';
        errors.newPassword = validatePassword(newPassword.value);
        errors.repeatPassword =
          repeatPassword.value === newPassword.value
            ? ''
            : 'Passwords do not match';
      }
      return errors;
    },
    submit: async () => {
      const user = await updateUser({
        name: name.value,
        email: email.value,
        gender: gender.value,
        avatar,
        oldPassword: oldPassword.value,
        newPassword: newPassword.value,
      });
      emit(USER_CHANGED, user);
      closeModal('setting');
      notify('Your settings are saved');
    },
  });
}
