import { deleteAccount, signIn } from './api';
import { clearErrors, handleSubmit, validateEmail } from './form';
import { getModal } from './modal';

const checkPassword = ({ value }) => (value ? '' : 'Enter your password');

// Вікно в профілі
const modalRef = getModal('account');

if (modalRef) {
  const formRef = modalRef.querySelector('.js-account-form');
  const { password } = formRef.elements;

  modalRef.addEventListener('modal:open', () => {
    formRef.reset();
    clearErrors(formRef);
  });

  handleSubmit(formRef, {
    validate: () => ({ password: checkPassword(password) }),
    submit: async () => {
      await deleteAccount(password.value);
      location.replace('./index.html');
    },
  });
}

// Сторінка delete-account.html: працює без застосунку й без входу.
// Її адресу вимагає Google Play
const pageFormRef = document.querySelector('.js-delete-page-form');

if (pageFormRef) {
  const { email, password } = pageFormRef.elements;
  const doneRef = document.querySelector('.js-delete-page-done');

  handleSubmit(pageFormRef, {
    validate: () => ({
      email: validateEmail(email.value),
      password: checkPassword(password),
    }),
    submit: async () => {
      await signIn({ email: email.value, password: password.value });
      await deleteAccount(password.value);
      pageFormRef.reset();
      pageFormRef.hidden = true;
      doneRef.hidden = false;
      doneRef.querySelector('h1').focus();
    },
  });
}
