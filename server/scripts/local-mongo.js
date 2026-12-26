import { fileURLToPath } from 'node:url';
import { MongoMemoryServer } from 'mongodb-memory-server';

// Без явної папки пакет шукає програму MongoDB залежно від того, звідки
// запущено npm, і може завантажувати ті самі 370 МБ удруге
const downloadDir = fileURLToPath(new URL('../.mongodb', import.meta.url));

export const startLocalMongo = instance =>
  MongoMemoryServer.create({ binary: { downloadDir }, instance });
