import { defineConfig } from 'vite';
import glob from 'glob';
import injectHTML from 'vite-plugin-html-inject';
import FullReload from 'vite-plugin-full-reload';

// Сайт відкриваємо саме в Google Chrome — окремим вікном, а не всередині редактора
const CHROME =
  { win32: 'chrome', darwin: 'google chrome' }[process.platform] ??
  'google-chrome';

export default defineConfig(({ command }) => {
  if (command === 'serve') process.env.BROWSER = CHROME;
  return {
    root: 'src',
    server: {
      open: true, // npm run dev одразу відкриває сайт
      proxy: { '/api': 'http://127.0.0.1:3000' }, // запити до бекенда (server/)
    },
    preview: { open: true },
    build: {
      sourcemap: false, // карти показували б усім вихідний код із коментарями
      emptyOutDir: true,
      rollupOptions: {
        // Кожен .html у src/ — окрема сторінка; шляхи повні, бо root — це src/
        input: glob.sync('./src/*.html', { absolute: true }),
      },
      outDir: '../dist',
    },
    plugins: [injectHTML(), FullReload(['./src/**/**.html'])],
  };
});
