// Переносить малюнки сайту в застосунок: npm run assets
// Правити треба оригінали в src/, а не згенеровані файли
const fs = require('node:fs');
const path = require('node:path');

const SITE = path.join(__dirname, '../../src');
const SCENE = path.join(__dirname, '../assets/scene');
const OUT = path.join(__dirname, '../src/assets/svg.js');

const read = file => fs.readFileSync(path.join(SITE, file), 'utf8');

// Іконки: <symbol> зі спрайту -> окремий <svg>
const icons = [
  ...read('img/icons.svg').matchAll(
    /<symbol id="icon-([^"]+)" viewBox="([^"]+)"([^>]*)>(.*?)<\/symbol>/gs
  ),
].map(([, id, viewBox, rest, body]) => {
  const ratio = rest.match(/preserveAspectRatio="[^"]+"/)?.[0] ?? '';
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" ${ratio}>${body}</svg>`;
  return `  '${id}': '${xml}',`;
});

// Логотип: очі окремо, бо вони кліпають
const source = read('img/logo.svg').replace(/>\s+</g, '><').trim();
const [eyes] = source.match(/<g class="logo-eyes".*?<\/g>/s);
const [head] = source.match(/^<svg[^>]*>/);
// класи й aria потрібні лише сайту
const clean = xml => xml.replace(/ (class|aria-hidden)="[^"]*"/g, '');
const logo = {
  body: clean(source.replace(eyes, '')),
  eyes: clean(`${head}${eyes}</svg>`),
};

// Місце для води всередині пляшки
const [, tank] = read('partials/live-bottle.html').match(
  /<clipPath id="bottle-tank">\s*<path d="([^"]+)"/
);

fs.writeFileSync(
  OUT,
  `// Згенеровано командою npm run assets. Не редагувати вручну
export const icons = {
${icons.join('\n')}
};

export const logo = {
  body: '${logo.body}',
  eyes: '${logo.eyes}',
};

export const tank =
  '${tank}';
`
);

// Пляшка, море й світло. Копії потрібні, бо на збірку APK src/ не надсилаємо
fs.rmSync(SCENE, { recursive: true, force: true });
fs.cpSync(path.join(SITE, 'img/scene'), SCENE, { recursive: true });

console.log(`Saved ${path.relative(process.cwd(), OUT)} and assets/scene`);
