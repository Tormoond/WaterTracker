import { isStill } from './live-bottle';
import bubble1 from '../img/scene/bubble-1.webp';
import bubble2 from '../img/scene/bubble-2.webp';
import bubble3 from '../img/scene/bubble-3.webp';
import bubble4 from '../img/scene/bubble-4.webp';

// Перехід між вкладками: знизу здіймається рій бульбашок, сторінка між ними
// розчиняється до свого тла, міняється вкладка, і другий рій її відкриває.
// Ті самі числа, що й у застосунку: app/src/components/fizz.js — змінив там,
// зміни й тут. Час — у мілісекундах
const RISE = 520;
const LEAVE = 480;
const WAIT = 600; // довше на нову вкладку не чекаємо
const DRIFT = 0.05; // поки чекаємо, тло поволі йде далі
const EDGE = 0.2; // плавний край тла, у частках його висоти (css/fizz.css)

// Рій: кожна бульбашка має своє місце, розмір, колір, час і шлях.
// Розміри — для екрана завширшки 390, на ширшому бульбашки більші
const BUBBLES = [bubble1, bubble2, bubble3, bubble4];
const SIZES = [30, 62, 18, 104, 40, 24, 84, 52, 148, 20, 70, 34, 122, 26, 46];
const createSwarm = (count, spread, shift) =>
  Array.from({ length: count }, (_, index) => {
    const size = SIZES[index % SIZES.length];
    return {
      size,
      kind: index % BUBBLES.length,
      x: (index * 0.618 + shift) % 1, // місце по ширині екрана
      start: ((index * 0.4142 + shift) % 1) * spread, // коли вирушає
      flight: 690 - size * 1.4, // великі спливають швидше
      end: index % 4 === 1 ? 0.45 + ((index * 0.732) % 0.5) : 1, // де лопає
    };
  });
const FIRST = createSwarm(80, 600, 0);
const SECOND = createSwarm(44, 400, 0.37);

const STEPS = Array.from({ length: 21 }, (_, index) => index / 20);

const createBubble = (fizzRef, item) => {
  const { x, kind, start, flight, end } = item;
  const ref = new Image();
  ref.className = 'fizz-bubble';
  ref.alt = '';
  ref.style.setProperty('--x', x);
  ref.style.setProperty('--size', item.size);
  fizzRef.append(ref);

  const fly = () => {
    const height = fizzRef.clientHeight;
    const size = (item.size * fizzRef.clientWidth) / 390;
    const frames = STEPS.map(way => {
      const sway = Math.sin((way * 1.5 + x) * 6.283) * (5 + size / 6);
      // що вище, то швидше: як у склянці
      const rise = way * (0.75 + 0.25 * way) * end;
      // угорі більшає й лопає
      const pop = Math.max(0, way - 0.9) * 10;
      const scale = 0.8 + Math.min(way / 0.9, 1) * 0.2 + pop * 0.3;
      return {
        opacity: 1 - pop,
        transform: `translate(${sway}px, ${height - rise * (height + size)}px) scale(${scale})`,
      };
    });
    return ref.animate(frames, { duration: flight, delay: start }).finished;
  };

  const load = () => {
    ref.src = BUBBLES[kind];
    return ref.decode();
  };

  return { fly, load };
};

// rise(change) — бульбашки здіймаються і, коли сторінка зникла, викликають
// change. Повертає false, якщо не може: тоді вкладку треба змінити одразу.
// leave() — нова вкладка готова, її можна відкривати
export const createFizz = fizzRef => {
  const veilRef = fizzRef.querySelector('.js-fizz-veil');
  const first = FIRST.map(item => createBubble(fizzRef, item));
  const second = SECOND.map(item => createBubble(fizzRef, item));

  let phase = 'idle'; // 'rise', 'cover', 'leave'
  let change = null;
  let timer = null;
  let isLoading = false;
  let isLoaded = false;

  // На широкому екрані бульбашки не потрібні
  const load = async () => {
    if (isLoading || getComputedStyle(fizzRef).display === 'none') return;
    isLoading = true;
    try {
      await Promise.all([...first, ...second].map(bubble => bubble.load()));
      isLoaded = true;
    } catch {
      isLoading = false; // немає зв'язку: спробуємо з наступним дотиком
    }
  };

  // way: 1 — тло закрило сторінку, 2 — воно вже над екраном
  const toTransform = way =>
    `translateY(${-(EDGE + (way - 1) * (1 - EDGE)) * 100}%)`;

  const move = (from, to, duration, easing) =>
    veilRef.animate([{ transform: from }, { transform: to }], {
      duration,
      easing,
      fill: 'forwards',
    }).finished;

  const leave = async () => {
    if (phase !== 'cover') return;
    phase = 'leave';
    clearTimeout(timer);
    const { transform } = getComputedStyle(veilRef);
    const swarm = Promise.all(second.map(bubble => bubble.fly()));
    const easing = 'cubic-bezier(0.5, 0, 0.8, 0.7)';
    await move(transform, toTransform(2), LEAVE, easing);
    veilRef.getAnimations().forEach(animation => animation.cancel());
    phase = 'idle';
    await swarm;
    // поки спливали останні, могли вибрати ще одну вкладку
    if (phase === 'idle') fizzRef.classList.remove('is-on');
  };

  const cover = () => {
    phase = 'cover';
    move(toTransform(1), toTransform(1 + DRIFT), WAIT, 'linear');
    timer = setTimeout(leave, WAIT);
    change();
  };

  const rise = nextChange => {
    if (phase === 'rise') {
      change = nextChange; // передумали, поки бульбашки здіймалися
      return true;
    }
    if (!isLoaded) load();
    if (isStill() || phase !== 'idle' || !isLoaded) return false;
    phase = 'rise';
    change = nextChange;
    fizzRef.classList.add('is-on');
    first.forEach(bubble => bubble.fly());
    const easing = 'cubic-bezier(0.55, 0, 0.7, 1)';
    move('translateY(50%)', toTransform(1), RISE, easing).then(cover);
    return true;
  };

  return { load, rise, leave, isRising: () => phase === 'rise' };
};
