// Локальна MongoDB для розробки: нічого встановлювати не треба.
// Дані лежать у server/.data і не зникають після перезапуску
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { startLocalMongo } from './local-mongo.js';

const PORT = 27027;

try {
  process.loadEnvFile(fileURLToPath(new URL('../.env', import.meta.url)));
} catch {
  // .env необов'язковий
}

if (process.env.MONGODB_URI) {
  console.log('MONGODB_URI is set, the local database is not needed');
  process.exit(0);
}

const dbPath = fileURLToPath(new URL('../.data', import.meta.url));
mkdirSync(dbPath, { recursive: true });

const database = await startLocalMongo({
  port: PORT,
  portGeneration: false,
  dbPath,
  storageEngine: 'wiredTiger',
});
console.log(`Local database: ${database.getUri()}`);

const stop = async () => {
  await database.stop({ doCleanup: false });
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
