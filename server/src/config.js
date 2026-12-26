const {
  NODE_ENV,
  MONGODB_URI,
  PORT = '3000',
  HOST,
  TRUST_PROXY = '0',
  SMTP_URL,
  MAIL_FROM,
} = process.env;

const isProduction = NODE_ENV === 'production';

if (isProduction && !MONGODB_URI) {
  throw new Error('MONGODB_URI is required in production');
}

if (SMTP_URL && !MAIL_FROM) {
  throw new Error('MAIL_FROM is required together with SMTP_URL');
}

export const config = {
  isProduction,
  mongoUri: MONGODB_URI || 'mongodb://127.0.0.1:27027/water-tracker',
  port: Number(PORT),
  // У розробці сервер доступний лише з цього комп'ютера
  host: HOST || (isProduction ? '0.0.0.0' : '127.0.0.1'),
  trustProxy: Number(TRUST_PROXY),
  sessionDays: 30,
  smtpUrl: SMTP_URL,
  mailFrom: MAIL_FROM,
};
