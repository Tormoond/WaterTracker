import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { StyleSheet, useColorScheme } from 'react-native';
import { readItem, saveItem } from '../helpers/storage';
import { themes } from '../theme';

const THEME_KEY = 'wt-theme';
const ThemeContext = createContext(null);

export const ThemeProvider = ({ children }) => {
  const system = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [chosen, setChosen] = useState(null); // null — як у системі
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    readItem(THEME_KEY).then(saved => {
      if (saved in themes) setChosen(saved);
      setIsReady(true);
    });
  }, []);

  const name = chosen ?? system;
  const toggle = useCallback(() => {
    const next = name === 'dark' ? 'light' : 'dark';
    setChosen(next);
    saveItem(THEME_KEY, next).catch(() => {}); // не збереглося — не біда
  }, [name]);

  const value = useMemo(
    () => ({ name, colors: themes[name], toggle, isReady }),
    [name, toggle, isReady]
  );
  return <ThemeContext value={value}>{children}</ThemeContext>;
};

export const useTheme = () => useContext(ThemeContext);

// const createStyles = colors => ({ box: { color: colors.main } })
export const useStyles = createStyles => {
  const { colors } = useTheme();
  return useMemo(
    () => StyleSheet.create(createStyles(colors)),
    [createStyles, colors]
  );
};
