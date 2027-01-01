import { MemoryStore } from 'express-rate-limit';

const HOUR = 60 * 60 * 1000;
const MAX_NOTICES = 3; // на одну адресу за годину: цими листами не закидати

// Попередження власнику акаунта. Лист іде вже після відповіді: зміна відбулася,
// навіть якщо пошта не працює
export const createNotices = ({ sendMail, isMailReady }) => {
  const sent = new MemoryStore();
  sent.init({ windowMs: HOUR });

  const notify = async (to, subject, text) => {
    if (!isMailReady) return;
    try {
      const { totalHits } = await sent.increment(to);
      if (totalHits <= MAX_NOTICES) await sendMail({ to, subject, text });
    } catch (error) {
      console.error(`Security notice was not sent: ${error.message}`);
    }
  };

  return {
    passwordChanged: to =>
      notify(
        to,
        'Your password was changed',
        'The password of your Tracker of Water account was changed, and all ' +
          'other devices were signed out.\n\n' +
          'If it was you, there is nothing to do. If not, set a new password ' +
          'now: choose “Forgot password?” on the sign-in page.'
      ),
    // Нової адреси не називаємо: стару скриньку міг читати хтось інший
    emailChanged: to =>
      notify(
        to,
        'Your email was changed',
        'The email of your Tracker of Water account was changed. This address ' +
          'no longer opens it.\n\n' +
          'If it was you, there is nothing to do. If not, someone knows your ' +
          'password: write to us (the address is in our Privacy policy) and ' +
          'change this password everywhere else you use it.'
      ),
  };
};
