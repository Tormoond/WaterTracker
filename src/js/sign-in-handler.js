import { signIn } from './api';
import { handleSubmit, validateEmail } from './form';

const formRef = document.querySelector('.js-sign-in-form');

if (formRef) {
  const { email, password } = formRef.elements;

  handleSubmit(formRef, {
    validate: () => ({
      email: validateEmail(email.value),
      password: password.value ? '' : 'Enter your password',
    }),
    submit: async () => {
      await signIn({ email: email.value, password: password.value });
      location.replace('./home.html');
    },
  });
}
