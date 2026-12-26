import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { config } from './config.js';
import { handleError } from './middlewares/handle-error.js';
import { HttpError } from './http-error.js';
import { createAuthRouter } from './routes/auth.js';
import { userRouter } from './routes/user.js';
import { waterRouter } from './routes/water.js';
import * as mail from './services/mail.js';

const SITE_DIR = fileURLToPath(new URL('../../dist', import.meta.url));

// sendMail підміняють тести, щоб не слати справжніх листів
export const createApp = ({
  authLimit = 20,
  sendMail = mail.sendMail,
  isMailReady = mail.isMailReady,
} = {}) => {
  const app = express();
  app.set('trust proxy', config.trustProxy);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'img-src': ["'self'", 'data:', 'blob:'], // аватари та їх попередній перегляд
          'upgrade-insecure-requests': config.isProduction ? [] : null,
        },
      },
    })
  );

  const api = express.Router();
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store'); // особисті дані не кешуємо
    next();
  });
  api.use(express.json({ limit: '200kb' }));
  api.use(cookieParser());

  api.get('/health', (req, res) => {
    const isReady = mongoose.connection.readyState === 1;
    res.status(isReady ? 200 : 503).json({ database: isReady });
  });
  api.use('/auth', createAuthRouter({ limit: authLimit, sendMail, isMailReady }));
  api.use('/user', userRouter);
  api.use('/water', waterRouter);
  api.use(() => {
    throw new HttpError(404, 'Not found');
  });
  app.use('/api', api);

  // Зібраний сайт (npm run build) віддає той самий сервер, тож cookie спільні
  if (existsSync(SITE_DIR)) {
    app.use(
      '/assets', // у назвах цих файлів є хеш, тому їх можна кешувати назавжди
      express.static(`${SITE_DIR}/assets`, { immutable: true, maxAge: '1y' })
    );
    app.use(express.static(SITE_DIR));
  }

  app.use(handleError);
  return app;
};
