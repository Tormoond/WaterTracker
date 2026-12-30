import { useEffect, useRef, useState } from 'react';
import { PanResponder, Platform, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useStyles } from '../context/theme-context';

const THUMB = 32;
const TRACK = 16;
const GRAB = 28; // наскільки повз бігунок може влучити палець

const createStyles = colors => ({
  // Висота під палець
  area: {
    height: 44,
    justifyContent: 'center',
    // у браузері горизонтальний рух наш, а вертикальний прокручує сторінку
    ...(Platform.OS === 'web' && { touchAction: 'pan-y', cursor: 'pointer' }),
  },
  track: {
    height: TRACK,
    borderRadius: TRACK / 2,
    overflow: 'hidden',
    backgroundColor: colors.border,
    pointerEvents: 'none',
  },
  fill: {
    height: TRACK,
    borderRadius: TRACK / 2,
    backgroundColor: colors.accent,
  },
  thumb: {
    position: 'absolute',
    width: THUMB,
    height: THUMB,
    borderWidth: 4,
    borderRadius: THUMB / 2,
    borderColor: colors.accent,
    backgroundColor: colors.thumb,
    pointerEvents: 'none',
  },
  // норму виконано — той самий знак, що й у календарі
  done: {
    borderColor: colors.doneBorder,
    backgroundColor: colors.done,
    boxShadow: `0 1px 6px ${colors.doneShadow}`,
  },
});

// position — shared value від 0 до 100, його змінює власник бігунка.
// onDrag(percent) — під час руху, onDrop(percent) — палець відпустили,
// onCancel — рух перервала система, isFull — норму виконано
export const WaterSlider = ({
  position,
  percent,
  isFull,
  isDisabled,
  onDrag,
  onDrop,
  onCancel,
}) => {
  const styles = useStyles(createStyles);
  const [length, setLength] = useState(0); // шлях бігунка в точках

  // Обробник жесту створюється один раз, тож свіжі дані бере звідси
  const latest = useRef({});
  useEffect(() => {
    latest.current = { length, percent, isDisabled, onDrag, onDrop, onCancel };
  });

  const [responder] = useState(() => {
    let touched = 0; // де торкнулися
    let start = 0; // де бігунок на початку руху
    const getPercent = dx => {
      const share = (start + dx) / latest.current.length;
      return Math.min(Math.max(share, 0), 1) * 100;
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: ({ nativeEvent }) => {
        touched = nativeEvent.locationX - THUMB / 2;
        return false; // чекаємо на рух
      },
      // Лише горизонтальний рух: вертикальний прокручує екран
      onMoveShouldSetPanResponder: (event, { dx, dy }) =>
        !latest.current.isDisabled &&
        latest.current.length > 0 &&
        Math.abs(dx) > 4 &&
        Math.abs(dx) > Math.abs(dy) * 1.5,
      onPanResponderGrant: ({ nativeEvent }) => {
        const thumb = (latest.current.percent / 100) * latest.current.length;
        const finger = nativeEvent.locationX - THUMB / 2;
        // Торкнулися бігунка — ведемо його з місця, інакше він іде до пальця
        start =
          Math.abs(touched - thumb) <= GRAB ? thumb + finger - touched : finger;
        latest.current.onDrag(getPercent(0));
      },
      onPanResponderMove: (event, { dx }) =>
        latest.current.onDrag(getPercent(dx)),
      onPanResponderRelease: (event, { dx }) =>
        latest.current.onDrop(getPercent(dx)),
      onPanResponderTerminate: () => latest.current.onCancel(),
      onPanResponderTerminationRequest: () => false,
    });
  });

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: (position.value / 100) * length }],
  }));
  const fillStyle = useAnimatedStyle(() => ({
    width: (position.value / 100) * length + THUMB / 2,
  }));

  return (
    <View
      // Для програм читання екрана це показник: воду вони додають кнопкою
      role="progressbar"
      aria-label="Water drunk today"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      onLayout={({ nativeEvent }) =>
        setLength(nativeEvent.layout.width - THUMB)
      }
      style={styles.area}
      {...responder.panHandlers}
    >
      <View style={styles.track}>
        <Animated.View style={[styles.fill, fillStyle]} />
      </View>
      <Animated.View
        style={[styles.thumb, isFull && styles.done, thumbStyle]}
      />
    </View>
  );
};
