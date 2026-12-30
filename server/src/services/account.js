import { HttpError } from '../http-error.js';
import { DayNorma } from '../models/day-norma.js';
import { Entry } from '../models/entry.js';
import { User } from '../models/user.js';
import { deleteResetCode } from './reset-codes.js';
import { deleteAllSessions } from './sessions.js';

const deleteData = userId =>
  Promise.all([
    deleteResetCode(userId),
    Entry.deleteMany({ user: userId }),
    DayNorma.deleteMany({ user: userId }),
  ]);

// Видаляє акаунт і всі його дані назавжди. Спершу сесії, щоб ніхто не додав
// нових записів, а сам акаунт — після даних: якщо щось не вдалося, людина ще
// може увійти й спробувати знову
export const deleteAccount = async userId => {
  await deleteAllSessions(userId);
  await deleteData(userId);
  await User.deleteOne({ _id: userId });
  await deleteData(userId); // те, що встигли дописати запити в дорозі
};

// Викликати після збереження нових даних: якщо акаунт тим часом видалили,
// прибирає їх за собою
export const confirmAccount = async userId => {
  if (await User.exists({ _id: userId })) return;
  await deleteData(userId);
  throw new HttpError(401, 'Please sign in again');
};
