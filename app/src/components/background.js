import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useTheme } from '../context/theme-context';
import { useClock } from '../helpers/use-clock';
import { Decor } from './svg';

const WAVES_HEIGHT = 952;

// x — місце по ширині екрана; start — звідки починає (0 — низ, 1 — верх);
// laps — скільки разів спливає за хвилину: дрібні повільніші, як у склянці
const bubble = (x, size, color, start, laps, isRing = false) => ({
  x,
  size,
  color,
  start,
  laps,
  isRing,
});
const BUBBLES = [
  bubble(0.94, 50, 'decor', 0.93, 5, true),
  bubble(0.08, 24, 'surface', 0.86, 4),
  bubble(0.69, 16, 'surface', 0.8, 3),
  bubble(0.86, 24, 'decor', 0.68, 4),
  bubble(0.17, 32, 'decor', 0.52, 5, true),
  bubble(0.93, 24, 'decor', 0.3, 4),
  bubble(0.06, 38, 'accentSoft', 0.16, 5, true),
  bubble(0.47, 26, 'decor', 0.03, 4),
  bubble(0.84, 32, 'accentSoft', 0.06, 5, true),
  // дрібні, щоб вода була газованою
  bubble(0.32, 7, 'accentSoft', 0.4, 3),
  bubble(0.36, 10, 'decor', 0.22, 3),
  bubble(0.58, 8, 'accentSoft', 0.62, 3),
  bubble(0.77, 6, 'accentSoft', 0.47, 2),
  bubble(0.12, 9, 'decor', 0.7, 3),
  bubble(0.53, 6, 'accentSoft', 0.9, 2),
  bubble(0.97, 8, 'accentSoft', 0.12, 3),
];
const TURN = Math.PI * 2;

const Bubble = ({ clock, width, height, item }) => {
  const { colors } = useTheme();
  const { x, size, color, start, laps, isRing } = item;
  const sway = 4 + size / 6;
  const animatedStyle = useAnimatedStyle(() => {
    const way = (start + clock.value * laps) % 1;
    return {
      transform: [
        // похитується на два повороти за підйом
        { translateX: Math.sin((way * 2 + x) * TURN) * sway },
        { translateY: height - way * (height + size) },
        // угорі тиск менший, і бульбашка трохи більшає
        { scale: 0.8 + way * 0.2 },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: x * width - size / 2,
          width: size,
          height: size,
          borderRadius: size / 2,
        },
        isRing
          ? { borderWidth: 3, borderColor: colors[color], opacity: 0.7 }
          : { backgroundColor: colors[color] },
        animatedStyle,
      ]}
    />
  );
};

export const Background = ({ hasWaves = false }) => {
  const { width } = useWindowDimensions();
  const [height, setHeight] = useState(0);
  const clock = useClock();
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        { overflow: 'hidden', pointerEvents: 'none' },
      ]}
      aria-hidden
      onLayout={({ nativeEvent }) => setHeight(nativeEvent.layout.height)}
    >
      {hasWaves && (
        <View style={{ position: 'absolute', bottom: 0, left: 0 }}>
          <Decor name="waves-mobile" width={width} height={WAVES_HEIGHT} />
        </View>
      )}
      {height > 0 &&
        BUBBLES.map(item => (
          <Bubble
            key={item.start}
            clock={clock}
            width={width}
            height={height}
            item={item}
          />
        ))}
    </View>
  );
};
