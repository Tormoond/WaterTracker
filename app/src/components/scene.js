import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '../context/theme-context';
import { useClock } from '../helpers/use-clock';
import { EASE } from '../theme';
import { Background } from './background';
import { Gradient } from './fade';

const DISC = 46; // радіус сонця в малюнку 200×200
const RAYS = Array.from({ length: 12 }, (_, index) => index * 30);
const PERIOD = 300; // довжина однієї хвилі
const FADE = { right: 0, left: 0, height: 48 };
const OVERSCROLL = 600; // небо над екраном, коли його тягнуть униз

// Хвиля пливе рівно на свою довжину, тож стику не видно
const Sea = ({ clock, height, crest, swing, color, laps }) => {
  const { width } = useWindowDimensions();
  const count = Math.ceil(width / PERIOD) + 1;
  const half = (depth, x) => `q${PERIOD / 4} ${depth} ${x} 0`;
  const wave = `${half(-swing, PERIOD / 2)}${half(swing, PERIOD / 2)}`;
  const length = count * PERIOD;
  const animatedStyle = useAnimatedStyle(() => {
    const way = (clock.value * Math.abs(laps)) % 1;
    return {
      transform: [{ translateX: -(laps > 0 ? way : 1 - way) * PERIOD }],
    };
  });
  return (
    <Animated.View
      style={[
        { position: 'absolute', bottom: -1, left: 0, width: length, height },
        animatedStyle,
      ]}
    >
      <Svg width={length} height={height}>
        <Path
          fill={color}
          d={`M0 ${crest}${wave.repeat(count)}V${height}H0Z`}
        />
      </Svg>
    </Animated.View>
  );
};

// Небо, сонце й вода за пляшкою — ті самі числа, що й у css/scene.css сайту.
// Що більше випито, то вище сонце: level — shared value від 0 до 100,
// без нього сонце вже зійшло. isFull — норму виконано, з'являються промені.
// bottle — ширина пляшки, lift — скільки води лишити під нею.
// isGround — сцена внизу екрана: небо переходить у його тло
export const Scene = ({
  bottle,
  level,
  isFull = true,
  lift = 0,
  isGround = false,
  style,
}) => {
  const { colors } = useTheme();
  const isStill = useReducedMotion();
  const clock = useClock();
  // без level фонтана не буде, тож і промені не чекають на нього
  const rays = useSharedValue(isFull && (isStill || !level) ? 1 : 0);
  const depth = bottle * 0.24;
  const horizon = depth + lift;
  const size = (bottle * 0.54 * 100) / DISC;

  // Фонтан ударив — сонце засяяло
  useEffect(() => {
    if (isStill) {
      rays.value = isFull ? 1 : 0;
      return;
    }
    const easing = Easing.bezier(...EASE);
    rays.value = isFull
      ? withDelay(900, withTiming(1, { duration: 400, easing }))
      : withTiming(0, { duration: 150 });
  }, [rays, isFull, isStill]);

  const sunStyle = useAnimatedStyle(() => {
    const share = level ? level.value / 100 : 1;
    const rise = share * (1.5 - share / 2);
    return {
      transform: [
        { translateX: (1 - share) * bottle * 0.44 },
        { translateY: (0.1 - 0.5 * rise) * bottle },
      ],
    };
  });
  const dawnStyle = useAnimatedStyle(() => ({
    opacity: 0.3 + (level ? level.value / 100 : 1) * 0.7,
  }));
  const raysStyle = useAnimatedStyle(() => ({
    opacity: rays.value,
    transform: [
      { rotate: `${clock.value * 360}deg` },
      { scale: 0.7 + rays.value * 0.3 },
    ],
  }));

  const sun = { width: size, height: size, viewBox: '-100 -100 200 200' };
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
      <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
        <View style={StyleSheet.absoluteFill}>
          <Gradient
            stops={[
              isGround ? ['0', colors.background, 0] : ['0', colors.sky],
              ['0.85', colors.skyLow],
            ]}
          />
        </View>
        <Animated.View style={[StyleSheet.absoluteFill, dawnStyle]}>
          <Gradient
            stops={[
              ['0.15', colors.dawn, 0],
              ['0.9', colors.dawn],
            ]}
          />
        </Animated.View>
        <Animated.View
          style={[
            {
              position: 'absolute',
              bottom: horizon - size / 2,
              left: '50%',
              marginLeft: -size / 2,
              width: size,
              height: size,
            },
            sunStyle,
          ]}
        >
          <Svg {...sun}>
            <Circle r={94} fill={colors.done} fillOpacity={0.16} />
            <Circle r={74} fill={colors.done} fillOpacity={0.16} />
            <Circle r={DISC} fill={colors.done} />
          </Svg>
          <Animated.View style={[StyleSheet.absoluteFill, raysStyle]}>
            <Svg {...sun}>
              {RAYS.map(angle => (
                <Path
                  key={angle}
                  d="M0-59v-11"
                  stroke={colors.done}
                  strokeWidth={6}
                  strokeLinecap="round"
                  transform={`rotate(${angle})`}
                />
              ))}
            </Svg>
          </Animated.View>
        </Animated.View>
        <Sea
          clock={clock}
          height={depth * 1.05 + lift}
          crest={depth * 0.12}
          swing={depth * 0.18}
          color={colors.seaBack}
          laps={-2}
        />
        {!isGround && <Background isSparse />}
        <Sea
          clock={clock}
          height={depth * 0.55 + lift}
          crest={depth * 0.09}
          swing={depth * -0.12}
          color={colors.background}
          laps={4}
        />
      </View>
      {!isGround && (
        // бульбашки, що спливають знизу, тануть біля води, а не обрізаються
        <View style={{ position: 'absolute', top: '100%', ...FADE }}>
          <Gradient
            stops={[
              ['0', colors.background],
              ['1', colors.background, 0],
            ]}
          />
        </View>
      )}
    </View>
  );
};
