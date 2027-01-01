import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { config } from './config.js';
import { handleError } from './middlewares/handle-error.js';
import { createLimiters, LIMITS } from './middlewares/limits.js';
import { rejectOtherSites } from './middlewares/same-site.js';
import { HttpError } from './http-error.js';
import { createAuthRouter } from './routes/auth.js';
import { createUserRouter } from './routes/user.js';
import { createWaterRouter } from './routes/water.js';
import * as mail from './services/mail.js';
import { createNotices } from './services/notices.js';

const SITE_DIR = fileURLToPath(new URL('../../dist', import.meta.url));

// Сайту не потрібні ні камера, ні мікрофон, ні місце: фото вибирають із файлів
const PERMISSIONS = ['camera', 'geolocation', 'microphone', 'payment', 'usb']
  .map(name => `${name}=()`)
  .join(', ');

// sendMail підміняють тести, щоб не слати справжніх листів, а limits — щоб
// перевірити обмеження кількома запитами
export const createApp = ({
  limits,
  sendMail = mail.sendMail,
  isMailReady = mail.isMailReady,
} = {}) => {
  const app = express();
  const limiters = createLimiters({ ...LIMITS, ...limits });
  const notices = createNotices({ sendMail, isMailReady });
  app.set('trust proxy', config.trustProxy);

  app.use(
    helmet({
      xFrameOptions: { action: 'deny' }, // те саме, що frame-ancestors, для старих браузерів
      contentSecurityPolicy: {
        directives: {
          'img-src': ["'self'", 'data:', 'blob:'], // аватари та їх попередній перегляд
          // Стилі й шрифти лише свої: чужий CSS теж уміє виносити дані
          'style-src': ["'self'"],
          'font-src': ["'self'"],
          'frame-ancestors': ["'none'"],
          'upgrade-insecure-requests': config.isProduction ? [] : null,
        },
      },
    })
  );

  app.use((req, res, next) => {
    res.set('Permissions-Policy', PERMISSIONS);
    next();
  });

  const api = express.Router();
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store'); // особисті дані не кешуємо
    next();
  });
  // До лімітів: за цією адресою хостинг стежить, чи сервер живий
  api.get('/health', (req, res) => {
    const isReady = mongoose.connection.readyState === 1;
    res.status(isReady ? 200 : 503).json({ database: isReady });
  });
  api.use(rejectOtherSites); // до лімітів: чужий сайт не витратить їх за людину
  api.use(limiters.api);
  api.use(express.json({ limit: '200kb' }));
  api.use(cookieParser());

  api.use(
    '/auth',
    createAuthRouter({ limiters, notices, sendMail, isMailReady })
  );
  api.use('/user', createUserRouter({ limiters, notices }));
  api.use('/water', createWaterRouter({ limiters }));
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
