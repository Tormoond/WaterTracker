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

// Пляшка по шарах для анімації (components/animated-bottle.js).
// Числа — порядок фігур у decor.svg. Без 7, 8 і 18–26: це намальована вода
// й бульбашки, їх замінюють живі
const splitBottle = xml => {
  const shapes = xml.match(/<path[^>]*>/g);
  if (shapes.length !== 32) {
    throw new Error('The bottle has changed: update splitBottle');
  }
  const wrap = (numbers, viewBox = '0 0 574 548') => {
    const body = numbers.map(number => shapes[number]).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${body}</svg>`;
  };
  const layers = {
    shadow: wrap([0]),
    splashBack: wrap([1, 2]),
    body: wrap([3, 4, 5, 6]),
    shade: wrap([9, 17, 27]),
    cap: wrap([10, 11, 12, 13, 14, 15, 16]),
    splashFront: wrap([28, 29, 30, 31]),
    // той самий сплеск, але щільний: б'є з горловини
    fountain: wrap([1], '120 319 335 204').replace(
      /fill="[^"]+" fill-opacity="[^"]+"/,
      'fill="{muted}"'
    ),
  };
  return layers;
};

const toCode = symbols =>
  symbols.map(([id, xml]) => `  '${id}': '${xml}',`).join('\n');

// бульбашки на тлі малює components/background.js
const skip = [
  'waves-desktop',
  'bubbles-mobile',
  'bubbles-tablet',
  'bubbles-desktop',
];
const decor = readSymbols('decor.svg').filter(([id]) => !skip.includes(id));

const bottleLayers = splitBottle(decor.find(([id]) => id === 'bottle')[1]);

fs.writeFileSync(
  OUT,
  `// Згенеровано командою npm run svg. Не редагувати вручну
export const icons = {
${toCode(readSymbols('icons.svg'))}
};

export const decor = {
${toCode(decor)}
};

export const bottleLayers = {
${toCode(Object.entries(bottleLayers))}
};
`
);
console.log(`Saved ${path.relative(process.cwd(), OUT)}`);
