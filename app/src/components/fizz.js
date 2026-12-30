import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { bubbles } from '../assets/scene';
import { useTheme } from '../context/theme-context';
import { Gradient } from './fade';

// Перехід між вкладками: знизу здіймається рій бульбашок, сторінка між ними
// розчиняється до свого тла, міняється вкладка, і другий рій її відкриває.
// Ті самі числа, що й на сайті: src/js/fizz.js — змінив там, зміни й тут.
// Час — у мілісекундах.
// Тут Animated із React Native, а не Reanimated: він рухає десятки окремих
// бульбашок прямо в системі, не перераховуючи щокадру весь екран
const RISE = 520;
const LEAVE = 480;
const WAIT = 600; // довше на нову вкладку не чекаємо
const DRIFT = 0.05; // поки чекаємо, тло поволі йде далі

// Тло, в якому розчиняється сторінка: дві висоти екрана, згори й знизу по
// EDGE цієї висоти — плавний край
const HEIGHT = 2;
const EDGE = 0.2;

// Рій: кожна бульбашка має своє місце, розмір, колір, час і шлях.
// Розміри — для екрана завширшки 390, на ширшому бульбашки більші
const SIZES = [30, 62, 18, 104, 40, 24, 84, 52, 148, 20, 70, 34, 122, 26, 46];
const createSwarm = (count, spread, shift) =>
  Array.from({ length: count }, (_, index) => {
    const size = SIZES[index % SIZES.length];
    return {
      size,
      kind: index % bubbles.length,
      x: (index * 0.618 + shift) % 1, // місце по ширині екрана
      start: ((index * 0.4142 + shift) % 1) * spread, // коли вирушає
      flight: 690 - size * 1.4, // великі спливають швидше
      end: index % 4 === 1 ? 0.45 + ((index * 0.732) % 0.5) : 1, // де лопає
    };
  });
const FIRST = createSwarm(80, 600, 0);
const SECOND = createSwarm(44, 400, 0.37);
const SWARM_TIME = 1280; // останні спливають уже над новою вкладкою

const STEPS = Array.from({ length: 13 }, (_, index) => index / 12);
const native = { useNativeDriver: Platform.OS !== 'web' };

const Bubble = ({ time, width, height, item }) => {
  const { x, kind, start, flight, end } = item;
  const size = (item.size * width) / 390;
  const way = time.interpolate({
    inputRange: [start, start + flight],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const along = toValue =>
    way.interpolate({ inputRange: STEPS, outputRange: STEPS.map(toValue) });
  const sway = 5 + size / 6;
  return (
    <Animated.Image
      source={bubbles[kind]}
      fadeDuration={0}
      style={{
        position: 'absolute',
        left: x * width - size / 2,
        width: size,
        height: size,
        opacity: way.interpolate({
          inputRange: [0, 0.001, 0.9, 1],
          outputRange: [0, 1, 1, 0],
        }),
        transform: [
          { translateX: along(t => Math.sin((t * 1.5 + x) * 6.283) * sway) },
          {
            // що вище, то швидше: як у склянці
            translateY: along(
              t => height - t * (0.75 + 0.25 * t) * end * (height + size)
            ),
          },
          {
            // угорі більшає й лопає
            scale: way.interpolate({
              inputRange: [0, 0.9, 1],
              outputRange: [0.8, 1, 1.3],
            }),
          },
        ],
      }}
    />
  );
};

const Swarm = ({ items, ...props }) =>
  items.map((item, index) => <Bubble key={index} item={item} {...props} />);

// ref.rise(change) — бульбашки здіймаються і, коли сторінка зникла,
// викликають change. Повертає false, якщо не може: тоді вкладку треба
// змінити одразу. ref.leave() — нова вкладка готова, її можна відкривати
export const Fizz = ({ ref }) => {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const isStill = useReducedMotion();
  // way: 0 — тло під екраном, 1 — закрило сторінку, 2 — над екраном
  const [{ way, first, second }] = useState(() => ({
    way: new Animated.Value(0),
    first: new Animated.Value(0),
    second: new Animated.Value(0),
  }));
  const phaseRef = useRef('idle'); // 'rise', 'cover', 'leave'
  const changeRef = useRef(null);
  const timerRef = useRef(null);
  const sheet = height * HEIGHT;

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const fly = swarm => {
    swarm.setValue(0);
    Animated.timing(swarm, {
      toValue: SWARM_TIME,
      duration: SWARM_TIME,
      easing: Easing.linear,
      ...native,
    }).start();
  };

  const move = (toValue, duration, easing, handleFinish) =>
    Animated.timing(way, { toValue, duration, easing, ...native }).start(
      ({ finished }) => finished && handleFinish?.()
    );

  const leave = () => {
    if (phaseRef.current !== 'cover') return;
    phaseRef.current = 'leave';
    clearTimeout(timerRef.current);
    fly(second);
    move(2, LEAVE, Easing.bezier(0.5, 0, 0.8, 0.7), () => {
      way.setValue(0);
      phaseRef.current = 'idle';
    });
  };

  const cover = () => {
    phaseRef.current = 'cover';
    move(1 + DRIFT, WAIT, Easing.linear);
    timerRef.current = setTimeout(leave, WAIT);
    changeRef.current();
  };

  const rise = change => {
    if (phaseRef.current === 'rise') {
      changeRef.current = change; // передумали, поки бульбашки здіймалися
      return true;
    }
    if (isStill || phaseRef.current !== 'idle') return false;
    phaseRef.current = 'rise';
    changeRef.current = change;
    fly(first);
    move(1, RISE, Easing.bezier(0.55, 0, 0.7, 1), cover);
    return true;
  };

  useImperativeHandle(ref, () => ({
    rise,
    leave,
    isRising: () => phaseRef.current === 'rise',
  }));

  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        { overflow: 'hidden', pointerEvents: 'none' },
      ]}
      aria-hidden
    >
      <Animated.View
        style={{
          width,
          height: sheet,
          opacity: way.interpolate({
            inputRange: [0, 0.001, 2],
            outputRange: [0, 1, 1],
          }),
          transform: [
            {
              translateY: way.interpolate({
                inputRange: [0, 1, 2],
                outputRange: [height, -sheet * EDGE, -sheet],
              }),
            },
          ],
        }}
      >
        <View style={{ height: sheet * EDGE }}>
          <Gradient
            stops={[
              ['0', colors.background, 0],
              ['1', colors.background],
            ]}
          />
        </View>
        <View style={{ flex: 1, backgroundColor: colors.background }} />
        <View style={{ height: sheet * EDGE }}>
          <Gradient
            stops={[
              ['0', colors.background],
              ['1', colors.background, 0],
            ]}
          />
        </View>
      </Animated.View>
      <Swarm items={FIRST} time={first} width={width} height={height} />
      <Swarm items={SECOND} time={second} width={width} height={height} />
    </View>
  );
};
