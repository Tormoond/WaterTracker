// Рух пляшки: падіння, хлюпання, фонтан. Ті самі числа, що й у застосунку:
// app/src/components/animated-bottle.js — змінив там, зміни й тут.
// Одиниці — розміри малюнка (viewBox 574×548), час — у мілісекундах
const WIDTH = 574;
const NECK = { x: 303, y: 88 };
const BASE = { x: 268, y: 505 };
// Рівень води: чим менший y, тим вище
const EMPTY_Y = 530;
const BOTTOM_Y = 513;
const FULL_Y = 142;
const NECK_Y = 74;
const WAVE = 100; // пів хвилі: на стільки вода зсувається за один хлюп

const START = 300; // сторінка встигає з'явитися
const FALL = 520;
const LANDED = START + FALL;
const POUR = 650; // за скільки вода доходить до горловини
const GOAL_TIME = 3000; // скільки триває фонтан
const LOAD_TIME = 5000; // довше на малюнки не чекаємо

// Кадри руху, намальовані в одному файлі рядами
const SPLASH = { columns: 4, rows: 4, width: 440, height: 212 };
const FOUNTAIN = { columns: 5, rows: 4, width: 340, height: 323 };

// Краплі: speedX і speedY — у частках ширини пляшки
const drop = (speedX, speedY, size) => ({ speedX, speedY, size });
const LANDING_DROPS = [
  drop(-0.75, 1.4, 7),
  drop(-0.55, 1.9, 10),
  drop(-0.32, 1.65, 6),
  drop(0.34, 1.85, 7),
  drop(0.55, 1.6, 11),
  drop(0.8, 1.3, 6),
];
const FOUNTAIN_DROPS = [
  drop(-0.85, 1.05, 9),
  drop(-0.6, 1.4, 12),
  drop(-0.42, 1.05, 7),
  drop(-0.25, 1.65, 9),
  drop(-0.1, 1.3, 14),
  drop(0.08, 1.7, 8),
  drop(0.22, 1.35, 12),
  drop(0.4, 1.6, 9),
  drop(0.58, 1.1, 13),
  drop(0.72, 1.4, 7),
  drop(0.95, 1.0, 9),
];
const GRAVITY = 2.6;

// Газ у воді: start — де бульбашка на початку (0 — дно, 1 — поверхня),
// laps — скільки разів спливає за хвилину
const BUBBLES_Y = 498;
const gas = (x, size, start, laps, isRing = false) => ({
  x,
  size,
  start,
  laps,
  isRing,
});
const GAS = [
  gas(212, 5, 0.1, 14),
  gas(228, 3, 0.55, 18),
  gas(240, 7, 0.8, 11, true),
  gas(255, 4, 0.3, 16),
  gas(268, 9, 0.62, 10),
  gas(280, 3, 0.02, 19),
  gas(292, 6, 0.42, 12, true),
  gas(305, 4, 0.9, 15),
  gas(315, 7, 0.22, 11),
  gas(326, 3, 0.7, 17),
];

// --- Значення в часі ---

const STEP = 1000 / 60;
const linear = t => t;
const easeIn = t => t * t;
const easeOut = t => t * (2 - t);
const easeInOut = t => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2);
const bounce = t => {
  const parts = [
    [1 / 2.75, 0, 0],
    [2 / 2.75, 1.5, 0.75],
    [2.5 / 2.75, 2.25, 0.9375],
    [Infinity, 2.625, 0.984375],
  ];
  const [, shift, height] = parts.find(([end]) => t < end);
  return 7.5625 * (t - shift / 2.75) ** 2 + height;
};

// Крок повертає ряд значень, по одному на кадр
const to =
  (target, duration, ease = easeInOut) =>
  from => {
    const count = Math.round(duration / STEP);
    return Array.from(
      { length: count },
      (_, index) => from + (target - from) * ease((index + 1) / count)
    );
  };
const wait = duration => from => to(from, duration)(from);
const spring = (target, damping, stiffness) => from => {
  const values = [];
  const dt = STEP / 1000 / 4;
  let value = from;
  let speed = 0;
  // 0.002 — менше за таку різницю око вже не бачить
  while (Math.abs(value - target) > 0.002 || Math.abs(speed) > 0.02) {
    for (let index = 0; index < 4; index += 1) {
      speed += (stiffness * (target - value) - damping * speed) * dt;
      value += speed * dt;
    }
    values.push(value);
  }
  return [...values, target];
};

const run = (from, ...steps) =>
  steps.reduce((values, step) => [...values, ...step(values.at(-1))], [from]);

const play = (ref, values, toFrame, delay = 0) =>
  ref.animate(values.map(toFrame), {
    duration: (values.length - 1) * STEP,
    delay,
    fill: 'backwards',
  });

// Показує кадри один за одним, як кіноплівка
const playFrames = (ref, { columns, rows, width, height }, duration, delay) => {
  const count = columns * rows;
  const frames = Array.from({ length: count + 1 }, (_, index) => {
    const frame = Math.min(index, count - 1);
    const x = (frame % columns) * width;
    const y = Math.floor(frame / columns) * height;
    return {
      opacity: index < count ? 1 : 0,
      transform: `translate(${-x}px, ${-y}px)`,
      easing: 'step-end',
    };
  });
  return ref.animate(frames, { duration, delay });
};

// Малюнки мають з'явитися до того, як пляшка впаде
const loadImages = bottleRef => {
  const files = [...bottleRef.querySelectorAll('image')].map(imageRef => {
    const image = new Image();
    image.src = imageRef.getAttribute('href');
    return image.decode().catch(() => {});
  });
  const limit = new Promise(resolve => {
    setTimeout(resolve, LOAD_TIME);
  });
  return Promise.race([Promise.all(files), limit]);
};

// У системі ввімкнено «менше руху»: вода просто показує рівень
export const isStill = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// 0–100 -> на скільки вода нижча за повну пляшку
export const toWaterY = percent =>
  (percent > 0 ? BOTTOM_Y - ((BOTTOM_Y - FULL_Y) * percent) / 100 : EMPTY_Y) -
  FULL_Y;

export const createBottle = bottleRef => {
  const find = name => bottleRef.querySelector(`.js-bottle-${name}`);
  const bodyRef = find('body');
  const waterRef = find('water');
  const fountainRef = find('fountain');
  const splashRefs = bottleRef.querySelectorAll('.js-bottle-splash');
  const sloshRefs = bottleRef.querySelectorAll('.js-bottle-slosh');

  let isFallen = false;
  let pouring = null; // вода йде до горловини
  let busyUntil = 0; // фонтан не перериваємо
  const loaded = loadImages(bottleRef);

  const addCircle = (parentRef, radius) => {
    const circleRef = document.createElementNS(
      'http://www.w3.org/2000/svg',
      'circle'
    );
    circleRef.setAttribute('r', radius);
    parentRef.append(circleRef);
    return circleRef;
  };

  GAS.forEach(({ x, size, start, laps, isRing }) => {
    const bubbleRef = addCircle(find('gas'), size * 1.2);
    bubbleRef.setAttribute('cx', x);
    bubbleRef.setAttribute('cy', BUBBLES_Y);
    bubbleRef.classList.toggle('is-ring', isRing);
    bubbleRef.style.setProperty('--time', `${60 / laps}s`);
    bubbleRef.style.setProperty('--start', `${(-start * 60) / laps}s`);
  });

  const addDrops = drops =>
    drops.map(({ size, ...speed }) => ({
      dropRef: addCircle(find('drops'), size * 1.2),
      ...speed,
    }));
  const landingDrops = addDrops(LANDING_DROPS);
  const fountainDrops = addDrops(FOUNTAIN_DROPS);

  // Крапля летить угору й падає до рівня floor
  const throwDrops = (drops, from, floor, duration, delay) => {
    drops.forEach(({ dropRef, speedX, speedY }) => {
      play(
        dropRef,
        run(0, to(1, duration, linear)),
        time => {
          const y = (GRAVITY * time * time - speedY * time) * WIDTH;
          const isFlying = time > 0 && time < 1 && y < floor;
          return {
            opacity: isFlying ? 1 : 0,
            transform: `translate(${from.x + speedX * time * WIDTH}px, ${from.y + y}px)`,
          };
        },
        delay
      );
    });
  };

  // turns — парне число: наприкінці хвиля стає рівно на своє місце
  const playSlosh = (delay, height, turns, duration) => {
    sloshRefs.forEach((ref, index) => {
      const direction = index === 0 ? 1 : -1; // дві хвилі — назустріч
      const start = direction > 0 ? -WAVE * turns : 0;
      play(
        ref,
        run(1, to(height / 4, 200), to(1, duration)),
        scale => ({ scale: `1 ${scale}` }),
        delay
      );
      play(
        ref,
        run(0, to(1, duration + 200, easeOut)),
        way => ({ translate: `${start + direction * way * WAVE * turns}px` }),
        delay
      );
    });
  };

  // Корона води довкола дна: задня половина — за пляшкою, передня — перед нею
  const playSplash = (delay, size, duration) => {
    splashRefs.forEach(ref => {
      ref.animate(
        { opacity: [1, 1], scale: [size, size] },
        { duration, delay }
      );
    });
    playFrames(find('splash-back'), SPLASH, duration, delay);
    playFrames(find('splash-front'), SPLASH, duration, delay);
  };

  // Рівень води змінився: вона піднімається (css/live-bottle.css) і хлюпає
  const slosh = () => {
    pouring?.cancel();
    if (isStill() || !isFallen) return;
    playSlosh(0, 14, 4, 1700);
    playSplash(80, 0.72, 760);
  };

  // Пляшка з уже випитою водою падає, стискається від удару,
  // з-під неї хлюпає вода
  const fall = async () => {
    await loaded;
    bottleRef.getBoundingClientRect(); // воду вже налито: без руху знизу
    bottleRef.classList.add('is-ready');
    isFallen = true;
    if (isStill()) return;
    const falling = run(
      1,
      to(0, FALL, easeIn),
      to(0.04, 130, easeOut),
      to(0, 130, easeIn)
    );
    play(
      bodyRef,
      falling,
      way => ({ translate: `0 ${-way * WIDTH * 1.7}px` }),
      START
    );
    play(
      bodyRef,
      run(-14, to(0, FALL), to(4, 130), spring(0, 5, 140)),
      angle => ({ rotate: `${angle}deg` }),
      START
    );
    play(
      bodyRef,
      run(0, to(1, 80), spring(0, 7, 220)),
      squash => ({ scale: `${1 + squash * 0.07} ${1 - squash * 0.09}` }),
      LANDED
    );
    playSplash(LANDED - 60, 1.25, 1050);
    throwDrops(landingDrops, BASE, 0, 1000, LANDED);
    playSlosh(LANDED, 22, 6, 1900);
  };

  // Норму виконано: вода доходить до горловини й вибиває кришку
  const celebrate = () => {
    if (isStill() || Date.now() < busyUntil) return;
    busyUntil = Date.now() + GOAL_TIME;
    const { m42: surface } = new DOMMatrix(
      getComputedStyle(waterRef).transform
    );
    pouring = play(
      waterRef,
      run(surface, to(NECK_Y - FULL_Y, POUR, easeIn), wait(900), to(0, 900)),
      y => ({ transform: `translateY(${y}px)` })
    );
    playFrames(fountainRef, FOUNTAIN, 1500, POUR - 60);
    throwDrops(fountainDrops, NECK, BASE.y - NECK.y, 1600, POUR - 60);
    play(
      find('cap'),
      run(0, to(1, 380, easeOut), wait(450), to(0, 650, bounce)),
      cap => ({
        translate: `${cap * WIDTH * 0.05}px ${-cap * WIDTH * 0.42}px`,
        rotate: `${cap * 28}deg`,
      }),
      POUR - 80
    );
    playSplash(POUR + 560, 1.1, 1000);
    playSlosh(0, 20, 8, 2600);
  };

  // Без падіння: пляшка вже стоїть у воді
  const show = async () => {
    await loaded;
    bottleRef.classList.add('is-ready');
    isFallen = true;
  };

  return { fall, show, slosh, celebrate };
};
