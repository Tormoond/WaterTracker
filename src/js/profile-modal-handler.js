import { getCurrentUser, updateUser } from './api';
import { renderAvatar } from './avatar';
import { emit, USER_CHANGED } from './events';
import { clearErrors, handleSubmit, setError, validateEmail } from './form';
import { closeModal, getModal } from './modal';
import { notify, notifyError } from './notification';
import { resizePhoto } from './resize-photo';

const modalRef = getModal('profile');

if (modalRef) {
  const formRef = modalRef.querySelector('.js-profile-form');
  const avatarRef = modalRef.querySelector('.js-profile-avatar');
  const photoRef = modalRef.querySelector('.js-profile-photo');
  const passwordRef = modalRef.querySelector('.js-profile-password');
  const { name, email, gender, oldPassword } = formRef.elements;
  let avatar = null;
  let savedEmail = '';

  // Пароль питаємо лише для нової пошти: на неї приходить код для його скидання
  const isNewEmail = () =>
    email.value.trim().toLowerCase() !== savedEmail.toLowerCase();
  const showPassword = () => {
    passwordRef.hidden = !isNewEmail();
  };
  email.addEventListener('input', showPassword);

  modalRef.addEventListener('modal:open', async () => {
    formRef.reset();
    clearErrors(formRef);
    const user = await getCurrentUser().catch(notifyError);
    if (!user) return;
    avatar = user.avatar;
    name.value = user.name;
    email.value = user.email;
    savedEmail = user.email;
    showPassword();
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
    validate: () => ({
      name: name.value.trim() ? '' : 'Enter your name',
      email: validateEmail(email.value),
      oldPassword:
        isNewEmail() && !oldPassword.value ? 'Enter your current password' : '',
    }),
    submit: async () => {
      const user = await updateUser({
        name: name.value,
        email: email.value,
        gender: gender.value,
        avatar,
        ...(isNewEmail() && { oldPassword: oldPassword.value }),
      });
      emit(USER_CHANGED, user);
      closeModal('profile');
      notify('Profile saved');
    },
  });
}
