import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { drops, scenes } from '../assets/scene';
import { useTheme } from '../context/theme-context';
import { useClock } from '../helpers/use-clock';
import { EASE } from '../theme';
import { Background } from './background';
import { Gradient } from './fade';
import { Painting } from './painting';

const TURN = Math.PI * 2;
const SKY = { width: 1400, height: 900 };
const FADE = 48; // на цій висоті сцена переходить у тло сторінки
const OVERSCROLL = 600; // небо над екраном, коли його тягнуть униз

// Скільки води перед пляшкою і де обрій. Усі відстані сцени — у частках
// ширини пляшки, ті самі, що й у css/scene.css сайту
export const getShore = bottle => bottle * 0.07;
const getHorizon = (bottle, shore) => shore + bottle * 0.3;

// Хвилі. length, top, lift — у частках ширини пляшки, laps — скільки своїх
// довжин хвиля пропливає за хвилину, swell — скільки разів підіймається
const FAR = { length: 1.92, ratio: 0.1875, laps: 1, swell: 6, lift: 0 };
const MID = { length: 1.73, ratio: 0.1625, laps: -2, swell: 9, lift: 0.012 };
const NEAR = { length: 1.92, ratio: 0.2, laps: 3, swell: 11, lift: 0.018 };

// Малюнок повторюється без стику: хвиля пливе рівно на свою довжину
const Sea = ({ bottle, clock, name, wave, style }) => {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const { laps, swell, lift } = wave;
  const length = Math.round(bottle * wave.length);
  const height = length * wave.ratio;
  const count = Math.ceil(width / length) + 1;
  const animatedStyle = useAnimatedStyle(() => {
    const way = (clock.value * Math.abs(laps)) % 1;
    const rise = (1 - Math.cos(clock.value * swell * TURN)) / 2;
    return {
      transform: [
        { translateX: -(laps > 0 ? way : 1 - way) * length },
        { translateY: rise * lift * bottle },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: 0,
          flexDirection: 'row',
          width: length * count,
          height,
        },
        style,
        animatedStyle,
      ]}
    >
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={{ width: length, height }}>
          {/* заходить на сусідній: між ними не видно щілини */}
          <Painting
            source={scenes[theme.name][name]}
            style={{ width: length + 1 }}
          />
        </View>
      ))}
    </Animated.View>
  );
};

// Низ неба завжди біля обрію, хоч би яким високим було місце
const Sky = () => {
  const { name, colors } = useTheme();
  const [size, setSize] = useState(null);
  const scale =
    size && Math.max(size.width / SKY.width, size.height / SKY.height);
  const width = SKY.width * scale;
  return (
    <View
      style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}
      onLayout={({ nativeEvent }) => setSize(nativeEvent.layout)}
    >
      {size && (
        <Painting
          source={scenes[name].sky}
          style={{
            position: 'absolute',
            bottom: 0,
            left: (size.width - width) / 2,
            width,
            height: SKY.height * scale,
          }}
        />
      )}
      {/* угорі небо рівне: там шапка й текст */}
      <View style={StyleSheet.absoluteFill}>
        <Gradient
          stops={[
            ['0', colors.sky],
            ['0.45', colors.sky, 0],
          ]}
        />
      </View>
    </View>
  );
};

// Кола на воді довкола пляшки
const RIPPLES = [0, 1 / 3, 2 / 3];
const Ripple = ({ clock, start }) => {
  const { name } = useTheme();
  const animatedStyle = useAnimatedStyle(() => {
    const way = (start + clock.value * 11) % 1;
    return {
      opacity: interpolate(way, [0, 0.25, 1], [0, 0.85, 0]),
      transform: [{ scale: 0.32 + way * 0.78 }],
    };
  });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, animatedStyle]}>
      <Painting source={scenes[name].ripple} />
    </Animated.View>
  );
};

// Краплі, що пливуть у повітрі: x, y — звідки, у частках сцени;
// dx, dy — куди, size — розмір, у частках ширини пляшки; kind — яка саме
const DROPS = [
  { x: 8, y: 62, dx: 0.17, dy: -0.444, size: 0.081, kind: 0, laps: 5 },
  { x: 84, y: 58, dx: -0.126, dy: -0.556, size: 0.111, kind: 1, laps: 4 },
  { x: 22, y: 70, dx: -0.111, dy: -0.519, size: 0.052, kind: 4, laps: 5 },
  { x: 70, y: 72, dx: 0.148, dy: -0.63, size: 0.059, kind: 2, laps: 5 },
  { x: 92, y: 76, dx: -0.185, dy: -0.407, size: 0.056, kind: 5, laps: 4 },
  { x: 14, y: 44, dx: 0.111, dy: -0.333, size: 0.044, kind: 3, laps: 6 },
  // великі й бліді — найближчі до нас
  { x: -4, y: 82, dx: 0.222, dy: -0.704, size: 0.215, kind: 0, laps: 3 },
  { x: 88, y: 90, dx: -0.074, dy: -0.815, size: 0.17, kind: 3, laps: 3 },
  { x: 60, y: 48, dx: 0.259, dy: -0.296, size: 0.041, kind: 4, laps: 5 },
].map((item, index) => ({ ...item, start: (index * 0.37 + 0.15) % 1 }));

const Drop = ({ bottle, clock, item }) => {
  const { x, y, dx, dy, kind, laps, start } = item;
  const size = item.size * bottle;
  const alpha = item.size > 0.15 ? 0.4 : 0.95;
  const animatedStyle = useAnimatedStyle(() => {
    const way = (start + clock.value * laps) % 1;
    const steps = [0, 0.5, 1];
    const angle = interpolate(way, steps, [-14, 16, -10]);
    return {
      opacity: interpolate(way, [0, 0.15, 0.8, 1], [0, alpha, alpha, 0]),
      transform: [
        { translateX: interpolate(way, steps, [0, dx * 0.45, dx]) * bottle },
        { translateY: interpolate(way, steps, [0, dy * 0.6, dy]) * bottle },
        { rotate: `${angle}deg` },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          top: `${y}%`,
          left: `${x}%`,
          width: size,
          height: size,
          overflow: 'hidden',
        },
        animatedStyle,
      ]}
    >
      <Painting
        source={drops}
        style={{ width: size * 6, marginLeft: -size * kind }}
      />
    </Animated.View>
  );
};

// Мальоване море за пляшкою. Що більше випито, то вище й яскравіше світло:
// level — shared value від 0 до 100, без нього світло вже зійшло.
// isFull — норму виконано, світло золоте. bottle — ширина пляшки,
// shore — скільки води перед нею.
// isGround — сцена внизу екрана: небо переходить у його тло
export const Scene = ({
  bottle,
  shore = getShore(bottle),
  level,
  isFull = false,
  isGround = false,
  style,
}) => {
  const { name, colors } = useTheme();
  const isStill = useReducedMotion();
  const clock = useClock();
  const gold = useSharedValue(isFull && isStill ? 1 : 0);
  const horizon = getHorizon(bottle, shore);
  const size = bottle * 1.5;

  // Фонтан ударив — світло стає золотим
  useEffect(() => {
    if (isStill) {
      gold.value = isFull ? 1 : 0;
      return;
    }
    const easing = Easing.bezier(...EASE);
    gold.value = isFull
      ? withDelay(900, withTiming(1, { duration: 700, easing }))
      : withTiming(0, { duration: 150 });
  }, [gold, isFull, isStill]);

  const lightStyle = useAnimatedStyle(() => {
    const share = level ? level.value / 100 : 1;
    const rise = share * (1.5 - share / 2);
    return {
      opacity: 0.55 + share * 0.45,
      transform: [
        { translateX: (1 - share) * bottle * 0.22 },
        { translateY: (1 - rise) * bottle * 0.36 },
      ],
    };
  });
  const blueStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${clock.value * 360}deg` }],
  }));
  const goldStyle = useAnimatedStyle(() => ({
    opacity: gold.value,
    transform: [
      { rotate: `${clock.value * 360}deg` },
      { scale: 0.7 + gold.value * 0.42 },
    ],
  }));
  // відблиск світла на воді
  const shineStyle = useAnimatedStyle(() => ({
    opacity: 0.25 + (level ? level.value / 100 : 1) * 0.45,
    transform: [{ scaleX: 0.97 + Math.sin(clock.value * 8 * TURN) * 0.11 }],
  }));
  const goldShineStyle = useAnimatedStyle(() => ({ opacity: gold.value }));

  const art = scenes[name];
  return (
    <View
      aria-hidden
      style={[{ position: 'absolute', pointerEvents: 'none' }, style]}
    >
      {!isGround && (
        <View
          style={{
            position: 'absolute',
            top: -OVERSCROLL,
            right: 0,
            left: 0,
            height: OVERSCROLL + 1,
            backgroundColor: colors.sky,
          }}
        />
      )}
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            top: isGround ? FADE : 0,
            overflow: 'hidden',
            backgroundColor: colors.sky,
          },
        ]}
      >
        <View style={[StyleSheet.absoluteFill, { bottom: horizon - 2 }]}>
          <Sky />
        </View>
        <Animated.View
          style={[
            {
              position: 'absolute',
              bottom: shore + bottle * 0.52 - size / 2,
              left: '50%',
              width: size,
              height: size,
              marginLeft: -size / 2,
            },
            lightStyle,
          ]}
        >
          <Animated.View style={[StyleSheet.absoluteFill, blueStyle]}>
            <Painting source={art.light} />
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, goldStyle]}>
            <Painting source={art.gold} />
          </Animated.View>
        </Animated.View>
        <View style={{ position: 'absolute', bottom: horizon, left: 0 }}>
          <Sea
            bottle={bottle}
            clock={clock}
            name="far"
            wave={FAR}
            style={{ top: -bottle * 0.018 }}
          />
        </View>
        <Animated.View
          style={[
            {
              position: 'absolute',
              bottom: shore + bottle * 0.02,
              left: '50%',
              width: bottle * 1.24,
              height: bottle * 0.36,
              marginLeft: -bottle * 0.62,
            },
            shineStyle,
          ]}
        >
          <View style={StyleSheet.absoluteFill}>
            <Painting source={art.light} />
          </View>
          <Animated.View style={[StyleSheet.absoluteFill, goldShineStyle]}>
            <Painting source={art.gold} />
          </Animated.View>
        </Animated.View>
        <View style={{ position: 'absolute', bottom: horizon, left: 0 }}>
          <Sea
            bottle={bottle}
            clock={clock}
            name="mid"
            wave={MID}
            style={{ top: bottle * 0.13 }}
          />
        </View>
        <View
          style={{
            position: 'absolute',
            bottom: shore - bottle * 0.02,
            left: '50%',
            width: bottle * 1.2,
            height: bottle * 0.28,
            marginLeft: -bottle * 0.62,
          }}
        >
          {RIPPLES.map(start => (
            <Ripple key={start} clock={clock} start={start} />
          ))}
        </View>
        <Background isSparse />
        {DROPS.map(item => (
          <Drop key={item.start} bottle={bottle} clock={clock} item={item} />
        ))}
        {isGround && (
          <View style={StyleSheet.absoluteFill}>
            <Gradient
              stops={[
                ['0', colors.background],
                ['0.45', colors.background, 0],
              ]}
            />
          </View>
        )}
      </View>
      {/* бульбашки сторінки тануть біля сцени, а не обрізаються */}
      <View
        style={[
          { position: 'absolute', right: 0, left: 0, height: FADE },
          isGround ? { top: 0 } : { top: '100%' },
        ]}
      >
        <Gradient
          stops={[
            ['0', colors.background, isGround ? 0 : 1],
            ['1', colors.background, isGround ? 1 : 0],
          ]}
        />
      </View>
    </View>
  );
};

// Ближня хвиля: закриває дно пляшки, тож пляшка стоїть у воді.
// color — у що вода переходить під сценою
export const SceneFront = ({
  bottle,
  shore = getShore(bottle),
  color,
  style,
}) => {
  const clock = useClock();
  return (
    <View
      aria-hidden
      style={[
        {
          position: 'absolute',
          bottom: 0,
          zIndex: 2, // над пляшкою
          height: shore + bottle * 0.19,
          overflow: 'hidden',
          pointerEvents: 'none',
        },
        style,
      ]}
    >
      <Sea
        bottle={bottle}
        clock={clock}
        name="near"
        wave={NEAR}
        style={{ top: bottle * 0.018 }}
      />
      {/* трохи нижче за край, щоб хвиля не визирала тонкою смужкою */}
      <View style={[StyleSheet.absoluteFill, { top: '45%', bottom: -2 }]}>
        <Gradient
          stops={[
            ['0', color, 0],
            ['0.96', color],
          ]}
        />
      </View>
    </View>
  );
};
