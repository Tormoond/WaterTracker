import { useId, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { SvgXml } from 'react-native-svg';
import { logo } from '../assets/svg';
import { useClock } from '../helpers/use-clock';

const BLINKS = 10; // разів на хвилину

// Крапля з водою всередині. Зрідка кліпає
export const Logo = ({ size }) => {
  const clock = useClock();
  // у браузері на сторінці може бути два логотипи, тож назви різні
  const id = useId();
  const body = useMemo(() => logo.body.replaceAll('logo-', `${id}-`), [id]);
  const eyesStyle = useAnimatedStyle(() => {
    const way = (clock.value * BLINKS) % 1;
    return {
      transform: [
        { scaleY: interpolate(way, [0.96, 0.98, 1], [1, 0.1, 1], 'clamp') },
      ],
    };
  });
  return (
    <View style={{ width: size, height: size }}>
      <SvgXml xml={body} width={size} height={size} />
      <Animated.View style={[StyleSheet.absoluteFill, styles.eyes, eyesStyle]}>
        <SvgXml xml={logo.eyes} width={size} height={size} />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  eyes: { transformOrigin: '50% 67%' },
});
