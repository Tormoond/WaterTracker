import mongoose from 'mongoose';
import { createApp } from './app.js';
import { config } from './config.js';
import { isMailReady } from './services/mail.js';

const server = createApp().listen(config.port, config.host, error => {
  if (error) {
    console.error(`API did not start: ${error.message}`);
    process.exit(1);
  }
  console.log(`API: http://localhost:${config.port}`);
});

if (!isMailReady) {
  console.warn('SMTP_URL is not set: password reset is turned off');
}

mongoose
  .connect(config.mongoUri)
  .then(() => console.log('Database connected'))
  .catch(error => {
    console.error(`Database connection failed: ${error.message}`);
    process.exit(1);
  });

const stop = () => {
  server.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  });
  server.closeIdleConnections();
};

process.on('SIGINT', stop);
process.on('SIGTERM', stop);
