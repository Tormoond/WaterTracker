const THEME_KEY = 'wt-theme';
const rootRef = document.documentElement;
const toggleRef = document.querySelector('.js-theme-toggle');

const applyTheme = theme => {
  rootRef.dataset.theme = theme;
  toggleRef.setAttribute('aria-pressed', String(theme === 'dark'));
};

if (toggleRef) {
  applyTheme(rootRef.dataset.theme);

  toggleRef.addEventListener('click', () => {
    const theme = rootRef.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(theme);
    localStorage.setItem(THEME_KEY, theme);
  });

  // Поки користувач не вибрав тему сам, вона йде за системною
  matchMedia('(prefers-color-scheme: dark)').addEventListener(
    'change',
    ({ matches }) => {
      if (!localStorage.getItem(THEME_KEY)) {
        applyTheme(matches ? 'dark' : 'light');
      }
    }
  );
}
