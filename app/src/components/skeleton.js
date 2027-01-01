import { View } from 'react-native';
import { useTheme } from '../context/theme-context';

// Місце, де ось-ось з'являться дані
export const Skeleton = ({ width, height, radius = 8, style }) => {
  const { colors } = useTheme();
  return (
    <View
      aria-hidden
      style={[
        { width, height, borderRadius: radius, backgroundColor: colors.border },
        style,
      ]}
    />
  );
};
