// Мальовані малюнки: assets/scene — копії з src/img/scene сайту (npm run assets)
export const scenes = {
  light: {
    sky: require('../../assets/scene/sky-day.webp'),
    far: require('../../assets/scene/sea-far-day.webp'),
    mid: require('../../assets/scene/sea-mid-day.webp'),
    near: require('../../assets/scene/sea-near-day.webp'),
    light: require('../../assets/scene/light-day.webp'),
    gold: require('../../assets/scene/gold-day.webp'),
    ripple: require('../../assets/scene/ripple-day.webp'),
  },
  dark: {
    sky: require('../../assets/scene/sky-night.webp'),
    far: require('../../assets/scene/sea-far-night.webp'),
    mid: require('../../assets/scene/sea-mid-night.webp'),
    near: require('../../assets/scene/sea-near-night.webp'),
    light: require('../../assets/scene/light-night.webp'),
    gold: require('../../assets/scene/gold-night.webp'),
    ripple: require('../../assets/scene/ripple-night.webp'),
  },
};

export const bottle = {
  back: require('../../assets/scene/bottle-back.webp'),
  front: require('../../assets/scene/bottle-front.webp'),
  cap: require('../../assets/scene/bottle-cap.webp'),
};

// Кадри одного руху, намальовані рядами в одному файлі, як у кіноплівці
export const films = {
  splashBack: {
    source: require('../../assets/scene/splash-back.webp'),
    columns: 4,
    rows: 4,
  },
  splashFront: {
    source: require('../../assets/scene/splash-front.webp'),
    columns: 4,
    rows: 4,
  },
  fountain: {
    source: require('../../assets/scene/fountain.webp'),
    columns: 5,
    rows: 4,
  },
};

// Шість різних крапель в один ряд
export const drops = require('../../assets/scene/drops.webp');

// Чотири різні бульбашки
export const bubbles = [
  require('../../assets/scene/bubble-1.webp'),
  require('../../assets/scene/bubble-2.webp'),
  require('../../assets/scene/bubble-3.webp'),
  require('../../assets/scene/bubble-4.webp'),
];
