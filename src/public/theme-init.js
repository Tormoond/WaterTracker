// Тема ставиться до першого малювання, щоб сторінка не блимала.
// Окремий файл, а не код у <head>: політика безпеки сервера (CSP)
// забороняє скрипти всередині HTML
(function () {
  var theme = null;
  try {
    theme = localStorage.getItem('wt-theme');
  } catch (error) {
    // сховище недоступне — беремо системну тему
  }
  if (theme !== 'light' && theme !== 'dark') {
    theme = matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }
  document.documentElement.dataset.theme = theme;
})();
