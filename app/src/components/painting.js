import { Image, PixelRatio, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

// Мальований шар на все місце. Розміри завжди наші, а не самого файла,
// і без проявлення, яке Android додає сам
export const Painting = ({ style, ...props }) => (
  <Image
    resizeMode="stretch"
    fadeDuration={0}
    style={[{ width: '100%', height: '100%' }, style]}
    {...props}
  />
);

// Показує кадри один за одним. progress іде від 0 до 1: на початку й
// наприкінці нічого не видно
export const Frames = ({ film, width, height, progress, onLoad }) => {
  const { source, columns, rows } = film;
  const count = columns * rows;
  // цілі точки екрана, щоб не визирав край сусіднього кадру
  const frameWidth = PixelRatio.roundToNearestPixel(width);
  const frameHeight = PixelRatio.roundToNearestPixel(height);
  const animatedStyle = useAnimatedStyle(() => {
    const time = progress.value;
    const frame = Math.min(Math.floor(time * count), count - 1);
    return {
      opacity: time > 0 && time < 1 ? 1 : 0,
      transform: [
        { translateX: -(frame % columns) * frameWidth },
        { translateY: -Math.floor(frame / columns) * frameHeight },
      ],
    };
  });
  return (
    <View
      style={{ width: frameWidth, height: frameHeight, overflow: 'hidden' }}
    >
      <Animated.View
        style={[
          { width: frameWidth * columns, height: frameHeight * rows },
          animatedStyle,
        ]}
      >
        <Painting source={source} onLoad={onLoad} />
      </Animated.View>
    </View>
  );
};
