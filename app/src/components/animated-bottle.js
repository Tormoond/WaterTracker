import { useEffect, useId, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import { bottle, films } from '../assets/scene';
import { tank } from '../assets/svg';
import { useClock } from '../helpers/use-clock';
import { WATER } from '../theme';
import { Frames, Painting } from './painting';

const AnimatedPath = Animated.createAnimatedComponent(Path);

// Розміри всередині малюнка (viewBox 574×548)
const VIEW_WIDTH = 574;
const VIEW_HEIGHT = 548;
const NECK = { x: 303, y: 88 };
const BASE = { x: 268, y: 505 };
// Рівень води: чим менший y, тим вище
const EMPTY_Y = 530;
const BOTTOM_Y = 513;
const FULL_Y = 142;
const NECK_Y = 74;
// Де в малюнку лежать кадри сплеску й фонтана
const SPLASH = { x: -12, y: 292, width: 560, height: 270 };
const FOUNTAIN = { x: 103, y: -200, width: 400, height: 380 };

const START = 300; // мс; заставка чи значок оновлення встигає зникнути
const FALL = 520;
const LANDED = START + FALL;
const POUR = 650; // за скільки вода доходить до горловини
const CALM_WAVE = 4;
const GOAL_TIME = 3000; // скільки триває фонтан
const LOAD_TIME = 5000; // довше на малюнки не чекаємо
const TURN = Math.PI * 2;

export const toLevel = percent =>
  percent > 0 ? BOTTOM_Y - ((BOTTOM_Y - FULL_Y) * percent) / 100 : EMPTY_Y;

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

// Газ у воді: x — у розмірах малюнка, size — у точках екрана,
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

// Смуга води від поверхні й нижче за дно: скільки б її не було,
// кольори лежать на тій самій глибині
const getWave = (y, height, phase) => {
  'worklet';
  let d = '';
  for (let x = 160; x <= 400; x += 12) {
    const top = y + height * Math.sin(x / 32 + phase);
    d += `${d ? 'L' : 'M'}${x} ${top.toFixed(1)}`;
  }
  return `${d}V${y + 498}H160Z`;
};

// Бульбашка спливає від дна до поверхні води, скільки б її не було
const Bubble = ({ scale, level, clock, x, size, start, laps, isRing }) => {
  const animatedStyle = useAnimatedStyle(() => {
    const way = (start + clock.value * laps) % 1;
    const depth = BUBBLES_Y - level.value;
    const rise = way * Math.max(depth - 12, 0);
    const swing = Math.sin((way * 3 + start) * TURN) * 5;
    return {
      opacity:
        interpolate(way, [0, 0.12, 0.85, 1], [0, 1, 1, 0]) *
        interpolate(depth, [15, 45], [0, 1], 'clamp'),
      transform: [
        // пляшка нахилена, тож угору — це й трохи праворуч
        { translateX: (x + rise * 0.08 + swing) * scale },
        { translateY: (BUBBLES_Y - rise) * scale },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: -size / 2,
          top: -size / 2,
          width: size,
          height: size,
          borderRadius: size / 2,
        },
        isRing ? styles.ring : styles.bubble,
        animatedStyle,
      ]}
    />
  );
};

const Water = ({ width, height, level, wave, phase, clock }) => {
  const id = useId(); // у браузері на сторінці може бути дві пляшки
  // Спокійна вода теж пливе. Двадцять кадрів на секунду їй досить,
  // а телефон менше працює
  const tide = useDerivedValue(
    () => (Math.floor(clock.value * 1200) / 1200) * TURN
  );
  const frontProps = useAnimatedProps(() => ({
    d: getWave(level.value, wave.value, phase.value + tide.value * 8),
  }));
  // поверхня води, яку видно трохи згори
  const backProps = useAnimatedProps(() => ({
    d: getWave(
      level.value - 8,
      wave.value * 1.25,
      2 - phase.value - tide.value * 5
    ),
  }));
  return (
    <Svg
      width={width}
      height={height}
      viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
    >
      <Defs>
        <ClipPath id={`${id}tank`}>
          <Path d={tank} />
        </ClipPath>
        <LinearGradient id={`${id}water`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={WATER.top} />
          <Stop offset="0.09" stopColor={WATER.high} />
          <Stop offset="0.36" stopColor={WATER.low} />
          <Stop offset="0.72" stopColor={WATER.bottom} />
        </LinearGradient>
      </Defs>
      <G clipPath={`url(#${id}tank)`}>
        <AnimatedPath
          animatedProps={backProps}
          fill={WATER.crest}
          fillOpacity={0.6}
        />
        <AnimatedPath
          animatedProps={frontProps}
          fill={`url(#${id}water)`}
          fillOpacity={0.86}
          stroke={WATER.crest}
          strokeWidth={2.5}
        />
      </G>
    </Svg>
  );
};

// progress іде від 0 до 1; крапля летить угору й падає до рівня floor
const Drop = ({ width, from, floor, progress, speedX, speedY, size }) => {
  const id = useId();
  const scale = width / VIEW_WIDTH;
  const animatedStyle = useAnimatedStyle(() => {
    const time = progress.value;
    const y = (GRAVITY * time * time - speedY * time) * width;
    const isFlying = time > 0 && time < 1 && y < floor;
    return {
      opacity: isFlying ? 1 : 0,
      // невидима крапля повертається на місце: у браузері вона
      // розсувала б екран убік
      transform: [
        { translateX: isFlying ? speedX * time * width : 0 },
        { translateY: isFlying ? y : 0 },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: from.x * scale - size / 2,
          top: from.y * scale - size / 2,
        },
        animatedStyle,
      ]}
    >
      <Svg width={size} height={size} viewBox="0 0 10 10">
        <Defs>
          <RadialGradient id={id} cx="0.38" cy="0.3" r="0.75">
            <Stop offset="0" stopColor="#ffffff" />
            <Stop offset="0.45" stopColor={WATER.high} />
            <Stop offset="1" stopColor={WATER.bottom} />
          </RadialGradient>
        </Defs>
        <Circle cx={5} cy={5} r={5} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
};

// level — рівень води (shared value), його також змінює бігунок.
// isReady — дані завантажено. isCalm — пляшка стоїть у воді, а не падає.
// Нове значення fallKey кидає пляшку ще раз,
// settleKey — повертає воду до percent, якщо бігунок посунули й передумали.
// onGoal викликається, коли норму щойно виконано
export const AnimatedBottle = ({
  width,
  percent,
  level: givenLevel,
  isReady = true,
  isCalm = false,
  fallKey,
  settleKey,
  onGoal,
}) => {
  const height = (width * VIEW_HEIGHT) / VIEW_WIDTH;
  const scale = width / VIEW_WIDTH;
  // у телефоні вимкнено анімації або пляшка й має лише стояти
  const isStill = useReducedMotion() || isCalm;
  const ownLevel = useSharedValue(toLevel(percent));
  const level = givenLevel ?? ownLevel;
  const lastPercent = useRef(null);
  const lastFall = useRef(null);
  const busyUntil = useRef(0); // фонтан не перериваємо

  const fall = useSharedValue(isStill ? 0 : 1); // 1 — над екраном
  const squash = useSharedValue(0);
  const tilt = useSharedValue(0);
  const splash = useSharedValue(0);
  const splashSize = useSharedValue(1);
  const landing = useSharedValue(0);
  const wave = useSharedValue(CALM_WAVE);
  const phase = useSharedValue(0);
  const cap = useSharedValue(0); // 1 — кришка злетіла
  const fountain = useSharedValue(0);
  const clock = useClock();

  // Малюнки мають з'явитися до того, як пляшка впаде
  const [loadedCount, setLoadedCount] = useState(0);
  const isLoaded = loadedCount >= 5;
  const onLoad = () => setLoadedCount(count => count + 1);
  useEffect(() => {
    const timer = setTimeout(() => setLoadedCount(Infinity), LOAD_TIME);
    return () => clearTimeout(timer);
  }, []);

  const slosh = (delay, height, turns, duration) => {
    wave.value = withDelay(
      delay,
      withSequence(
        withTiming(height, { duration: 200 }),
        withTiming(CALM_WAVE, { duration })
      )
    );
    phase.value = 0;
    phase.value = withDelay(
      delay,
      withTiming(Math.PI * turns, {
        duration: duration + 200,
        easing: Easing.out(Easing.quad),
      })
    );
  };

  // Корона води довкола дна: задня половина — за пляшкою, передня — перед нею
  const playSplash = (delay, size, duration) => {
    splashSize.value = size;
    splash.value = 0;
    splash.value = withDelay(
      delay,
      withTiming(1, { duration, easing: Easing.linear })
    );
  };

  // Пляшка з уже випитою водою падає, стискається від удару,
  // з-під неї хлюпає вода
  const drop = () => {
    const quad = Easing.quad;
    level.value = toLevel(percent);
    fall.value = 1;
    fall.value = withDelay(
      START,
      withSequence(
        withTiming(0, { duration: FALL, easing: Easing.in(quad) }),
        withTiming(0.04, { duration: 130, easing: Easing.out(quad) }),
        withTiming(0, { duration: 130, easing: Easing.in(quad) })
      )
    );
    tilt.value = -14;
    tilt.value = withDelay(
      START,
      withSequence(
        withTiming(0, { duration: FALL }),
        withTiming(4, { duration: 130 }),
        withSpring(0, { damping: 5, stiffness: 140, mass: 1 })
      )
    );
    squash.value = withDelay(
      LANDED,
      withSequence(
        withTiming(1, { duration: 80 }),
        withSpring(0, { damping: 7, stiffness: 220, mass: 1 })
      )
    );
    playSplash(LANDED - 60, 1.25, 1050);
    landing.value = 0;
    landing.value = withDelay(
      LANDED,
      withTiming(1, { duration: 1000, easing: Easing.linear })
    );
    slosh(LANDED, 22, 6, 1900);
  };

  // Норму виконано: вода доходить до горловини й вибиває кришку
  const celebrate = () => {
    const quad = Easing.quad;
    busyUntil.current = Date.now() + GOAL_TIME;
    level.value = withSequence(
      withTiming(NECK_Y, { duration: POUR, easing: Easing.in(quad) }),
      withDelay(
        900,
        withTiming(FULL_Y, { duration: 900, easing: Easing.inOut(quad) })
      )
    );
    fountain.value = 0;
    fountain.value = withDelay(
      POUR - 60,
      withTiming(1, { duration: 1600, easing: Easing.linear })
    );
    cap.value = withDelay(
      POUR - 80,
      withSequence(
        withTiming(1, { duration: 380, easing: Easing.out(quad) }),
        withDelay(450, withTiming(0, { duration: 650, easing: Easing.bounce }))
      )
    );
    playSplash(POUR + 560, 1.1, 1000);
    slosh(0, 20, 8, 2600);
  };

  useEffect(() => {
    if (!isReady || !isLoaded) return;
    const previous = lastPercent.current;
    const isFall = lastFall.current !== fallKey;
    lastPercent.current = percent;
    lastFall.current = fallKey;

    if (isStill) {
      level.value = toLevel(percent);
      return;
    }
    const isBusy = Date.now() < busyUntil.current;
    if (percent === 100 && isBusy) return;
    if (isFall) {
      drop();
      return;
    }
    if (previous < 100 && percent === 100) {
      onGoal?.();
      celebrate();
      return;
    }
    level.value = withTiming(toLevel(percent), {
      duration: 1100,
      easing: Easing.out(Easing.cubic),
    });
    slosh(0, 14, 4, 1700);
    if (percent !== previous) playSplash(80, 0.72, 760);
    // Реагуємо лише на нові дані, а не на нові функції
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady, isLoaded, percent, fallKey, settleKey]);

  const bottleStyle = useAnimatedStyle(() => {
    // на воді пляшка ледь похитується
    const sway = Math.sin(clock.value * 10 * TURN);
    return {
      transform: [
        { translateY: -fall.value * width * 1.7 + (1 + sway * 4) * scale },
        { rotate: `${tilt.value + sway * 1.1}deg` },
        { scaleX: 1 + squash.value * 0.07 },
        { scaleY: 1 - squash.value * 0.09 },
      ],
    };
  });
  const splashStyle = useAnimatedStyle(() => ({
    transform: [{ scale: splashSize.value }],
  }));
  const capStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: cap.value * width * 0.05 },
      { translateY: -cap.value * width * 0.42 },
      { rotate: `${cap.value * 28}deg` },
    ],
  }));

  const place = ({ x, y }) => ({
    position: 'absolute',
    left: x * scale,
    top: y * scale,
  });
  const renderSplash = film => (
    <Animated.View style={[place(SPLASH), styles.splash, splashStyle]}>
      <Frames
        film={film}
        width={SPLASH.width * scale}
        height={SPLASH.height * scale}
        progress={splash}
        onLoad={onLoad}
      />
    </Animated.View>
  );

  return (
    <View style={[{ width, height }, styles.box]}>
      {renderSplash(films.splashBack)}
      <Animated.View
        style={[StyleSheet.absoluteFill, styles.base, bottleStyle]}
      >
        <Painting source={bottle.back} onLoad={onLoad} />
        <View style={StyleSheet.absoluteFill}>
          <Water
            width={width}
            height={height}
            level={level}
            wave={wave}
            phase={phase}
            clock={clock}
          />
        </View>
        {GAS.map(item => (
          <Bubble
            key={item.start}
            scale={scale}
            level={level}
            clock={clock}
            {...item}
          />
        ))}
        <View style={StyleSheet.absoluteFill}>
          <Painting source={bottle.front} onLoad={onLoad} />
        </View>
        <View style={place(FOUNTAIN)}>
          <Frames
            film={films.fountain}
            width={FOUNTAIN.width * scale}
            height={FOUNTAIN.height * scale}
            progress={fountain}
          />
        </View>
        <Animated.View style={[StyleSheet.absoluteFill, styles.cap, capStyle]}>
          <Painting source={bottle.cap} onLoad={onLoad} />
        </Animated.View>
      </Animated.View>
      {renderSplash(films.splashFront)}

      {LANDING_DROPS.map(item => (
        <Drop
          key={item.speedX}
          width={width}
          from={BASE}
          floor={0}
          progress={landing}
          {...item}
        />
      ))}
      {FOUNTAIN_DROPS.map(item => (
        <Drop
          key={item.speedX}
          width={width}
          from={NECK}
          floor={(BASE.y - NECK.y) * scale}
          progress={fountain}
          {...item}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  // пляшка й краплі вилітають за межі свого місця, але не заважають дотикам
  box: { zIndex: 1, pointerEvents: 'none' },
  base: { transformOrigin: '47% 94%' },
  cap: { transformOrigin: '53% 13%' },
  splash: { transformOrigin: '50% 77%' },
  bubble: { backgroundColor: `${WATER.crest}99` },
  ring: { borderWidth: 1, borderColor: WATER.crest },
});
