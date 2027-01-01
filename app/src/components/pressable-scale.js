import { Pressable } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { EASE } from '../theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const TIMING = { duration: 120, easing: Easing.bezier(...EASE) };

// Кнопка, що ледь стискається, щойно її торкнулися
export const PressableScale = ({ style, ...props }) => {
  const isStill = useReducedMotion();
  const pressed = useSharedValue(0);
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: 1 - pressed.value * 0.15,
    transform: [{ scale: isStill ? 1 : 1 - pressed.value * 0.03 }],
  }));
  const press = value => () => {
    pressed.value = withTiming(value, TIMING);
  };
  return (
    <AnimatedPressable
      onPressIn={press(1)}
      onPressOut={press(0)}
      style={[style, animatedStyle]}
      {...props}
    />
  );
};
