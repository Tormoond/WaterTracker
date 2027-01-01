import { createTransport } from 'nodemailer';
import { config } from '../config.js';

const transport = config.smtpUrl
  ? createTransport({
      url: config.smtpUrl,
      connectionTimeout: 15000,
      greetingTimeout: 15000,
      socketTimeout: 30000,
    })
  : null;

// У розробці без пошти лист друкується в термінал. На хостингу так не можна:
// код потрапив би в журнали
export const isMailReady = Boolean(transport) || !config.isProduction;

export const sendMail = async ({ to, subject, text }) => {
  if (!transport) {
    console.log(`\n--- Mail to ${to} ---\n${subject}\n\n${text}\n---\n`);
    return;
  }
  await transport.sendMail({
    from: config.mailFrom,
    to: { name: '', address: to }, // саме одна адреса, а не список через кому
    subject,
    text,
  });
};
