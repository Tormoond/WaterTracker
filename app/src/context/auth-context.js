import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import * as api from '../api';
import { readItem, removeItem, saveItem } from '../helpers/storage';

const TOKEN_KEY = 'wt-token';
const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  // loading — перевіряємо вхід, offline — немає зв'язку, ready — готово
  const [status, setStatus] = useState('loading');

  const forget = useCallback(async () => {
    api.setToken(null);
    setUser(null);
    await removeItem(TOKEN_KEY);
  }, []);

  const restore = useCallback(async () => {
    setStatus('loading');
    const token = await readItem(TOKEN_KEY);
    api.setToken(token);
    try {
      const session = token ? await api.getSession() : { user: null };
      if (token && !session.user) await forget();
      setUser(session.user);
      setStatus('ready');
    } catch {
      setStatus('offline'); // токен лишається: вхід не втрачено
    }
  }, [forget]);

  useEffect(() => {
    api.setSessionExpiredHandler(forget);
    restore();
  }, [forget, restore]);

  const value = useMemo(() => {
    const enter = async answer => {
      await saveItem(TOKEN_KEY, answer.token);
      api.setToken(answer.token);
      setUser(answer.user);
    };
    return {
      user,
      status,
      setUser,
      restore,
      signIn: async data => enter(await api.signIn(data)),
      signUp: async data => enter(await api.signUp(data)),
      resetPassword: async data => enter(await api.resetPassword(data)),
      updateUser: async data => {
        const answer = await api.updateUser(data);
        // Новий пароль завершує всі входи, тож цей телефон отримує новий ключ
        if (answer.token) await enter(answer);
        else setUser(answer.user);
      },
      deleteAccount: async password => {
        await api.deleteAccount(password);
        await forget();
      },
      signOut: async () => {
        // Вийти можна й без інтернету: тоді забуваємо токен лише в телефоні
        await api.signOut().catch(() => {});
        await forget();
      },
    };
  }, [user, status, restore, forget]);

  return <AuthContext value={value}>{children}</AuthContext>;
};

export const useAuth = () => useContext(AuthContext);
