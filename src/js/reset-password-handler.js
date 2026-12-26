import { requestReset, resetPassword } from './api';
import {
  handleSubmit,
  validateCode,
  validateEmail,
  validatePassword,
} from './form';
import { notify, notifyError } from './notification';

const RESEND_PAUSE = 60; // секунд; частіше сервер листів не надсилає

const forgotFormRef = document.querySelector('.js-forgot-form');
const resetFormRef = document.querySelector('.js-reset-form');

if (forgotFormRef && resetFormRef) {
  const { email } = forgotFormRef.elements;
  const { code, password, repeatPassword } = resetFormRef.elements;
  const resendRef = resetFormRef.querySelector('.js-reset-resend');
  let sentTo = '';

  const pauseResend = () => {
    const endsAt = Date.now() + RESEND_PAUSE * 1000;
    const update = () => {
      const left = Math.ceil((endsAt - Date.now()) / 1000);
      resendRef.disabled = left > 0;
      resendRef.textContent =
        left > 0 ? `Send a new code in ${left} s` : 'Send a new code';
      if (left <= 0) clearInterval(timerId);
    };
    const timerId = setInterval(update, 1000);
    update();
  };

  handleSubmit(forgotFormRef, {
    validate: () => ({ email: validateEmail(email.value) }),
    submit: async () => {
      sentTo = email.value.trim();
      await requestReset(sentTo);
      resetFormRef.querySelector('.js-reset-email').textContent = sentTo;
      forgotFormRef.hidden = true;
      resetFormRef.hidden = false;
      code.focus();
      pauseResend();
    },
  });

  resendRef.addEventListener('click', async () => {
    resendRef.disabled = true;
    try {
      await requestReset(sentTo);
      notify('Done. Check your email');
      pauseResend();
    } catch (error) {
      resendRef.disabled = false;
      notifyError(error);
    }
  });

  handleSubmit(resetFormRef, {
    validate: () => ({
      code: validateCode(code.value),
      password: validatePassword(password.value),
      repeatPassword:
        repeatPassword.value === password.value ? '' : 'Passwords do not match',
    }),
    submit: async () => {
      await resetPassword({
        email: sentTo,
        code: code.value,
        password: password.value,
      });
      location.replace('./home.html');
    },
  });
}
