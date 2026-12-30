import { DayNorma } from '../models/day-norma.js';
import { Entry } from '../models/entry.js';
import { User } from '../models/user.js';
import { deleteResetCode } from './reset-codes.js';
import { deleteAllSessions } from './sessions.js';

// Видаляє акаунт і всі його дані назавжди. Спершу сесії, щоб ніхто не додав
// нових записів, а сам акаунт — останнім: якщо щось не вдалося, людина ще може
// увійти й спробувати знову
export const deleteAccount = async userId => {
  await deleteAllSessions(userId);
  await Promise.all([
    deleteResetCode(userId),
    Entry.deleteMany({ user: userId }),
    DayNorma.deleteMany({ user: userId }),
  ]);
  await User.deleteOne({ _id: userId });
};
