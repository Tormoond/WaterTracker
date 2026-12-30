// Переносить картинки сайту (src/img/*.svg) у застосунок: npm run svg
// Правити треба оригінали в src/img/, а не згенерований файл
const fs = require('node:fs');
const path = require('node:path');

const IMG = path.join(__dirname, '../../src/img');
const OUT = path.join(__dirname, '../src/assets/svg.js');

const readSymbols = file => {
  const source = fs.readFileSync(path.join(IMG, file), 'utf8');
  const pattern =
    /<symbol id="([^"]+)" viewBox="([^"]+)"([^>]*)>(.*?)<\/symbol>/gs;
  return [...source.matchAll(pattern)].map(([, id, viewBox, rest, body]) => {
    const ratio = rest.match(/preserveAspectRatio="[^"]+"/)?.[0] ?? '';
    // var(--accent-soft) -> {accentSoft}: колір підставляється з теми
    const colored = body.replace(/var\(--([a-z-]+)\)/g, (_, name) => {
      const key = name.replace(/-(.)/g, (__, letter) => letter.toUpperCase());
      return `{${key}}`;
    });
    const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" ${ratio}>${colored}</svg>`;
    return [id.replace(/^icon-/, ''), xml];
  });
};

// Пляшка по шарах у тому порядку, як вони лежать один на одному.
// Живу пляшку складає components/animated-bottle.js: намальовану воду
// (water) там замінює рухома, а fountain б'є з горловини на 100%
const STILL_LAYERS = [
  'shadow',
  'splash-back',
  'body',
  'water',
  'shade',
  'cap',
  'splash-front',
];
const LIVE_LAYERS = [
  ...STILL_LAYERS.filter(name => name !== 'water'),
  'fountain',
];

const toCode = symbols =>
  symbols.map(([id, xml]) => `  '${id}': '${xml}',`).join('\n');

// решта decor.svg потрібна лише сайту
const decor = Object.fromEntries(readSymbols('decor.svg'));
const getLayer = name => decor[`bottle-${name}`];
const getShapes = name =>
  getLayer(name)
    .match(/<path[^>]*>/g)
    .join('');
const bottle = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 574 548">${STILL_LAYERS.map(getShapes).join('')}</svg>`;
const bottleLayers = LIVE_LAYERS.map(name => [
  name.replace(/-(.)/g, (_, letter) => letter.toUpperCase()),
  getLayer(name),
]);

fs.writeFileSync(
  OUT,
  `// Згенеровано командою npm run svg. Не редагувати вручну
export const icons = {
${toCode(readSymbols('icons.svg'))}
};

export const bottle =
  '${bottle}';

export const bottleLayers = {
${toCode(bottleLayers)}
};
`
);
console.log(`Saved ${path.relative(process.cwd(), OUT)}`);
