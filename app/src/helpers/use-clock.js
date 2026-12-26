import { useEffect } from 'react';
import {
  cancelAnimation,
  Easing,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

const LOOP = 60000;

// Нескінченний годинник: за хвилину йде від 0 до 1 і починає знову.
// Один годинник рухає всі бульбашки. Щоб на стику не було стрибка,
// усе, що від нього залежить, має робити за коло ціле число повторів
export const useClock = () => {
  const isStill = useReducedMotion(); // у телефоні вимкнено анімації
  const clock = useSharedValue(0);
  useEffect(() => {
    if (isStill) return undefined;
    clock.value = withRepeat(
      withTiming(1, { duration: LOOP, easing: Easing.linear }),
      -1
    );
    return () => cancelAnimation(clock);
  }, [isStill, clock]);
  return clock;
};
