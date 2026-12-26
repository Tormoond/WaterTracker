import { signUp } from './api';
import { handleSubmit, validateEmail, validatePassword } from './form';

const formRef = document.querySelector('.js-sign-up-form');

if (formRef) {
  const { email, password, repeatPassword } = formRef.elements;

  handleSubmit(formRef, {
    validate: () => ({
      email: validateEmail(email.value),
      password: validatePassword(password.value),
      repeatPassword:
        repeatPassword.value === password.value ? '' : 'Passwords do not match',
    }),
    submit: async () => {
      await signUp({ email: email.value, password: password.value });
      location.replace('./home.html');
    },
  });
}
