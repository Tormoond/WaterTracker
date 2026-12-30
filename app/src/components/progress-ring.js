import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '../context/theme-context';

const STROKE = 3;

// Кільце на синій картці календаря, заповнене на percent.
// 100% — сонце: оранжеве коло з білим краєм
export const ProgressRing = ({ size, percent }) => {
  const { colors } = useTheme();
  const center = size / 2;
  if (percent >= 100) {
    return (
      <View
        style={{
          width: size,
          height: size,
          borderWidth: size > 20 ? STROKE : 2,
          borderRadius: center,
          borderColor: colors.doneBorder,
          backgroundColor: colors.done,
          boxShadow: `0 1px 4px ${colors.doneShadow}`,
        }}
      />
    );
  }
  const radius = (size - STROKE) / 2;
  const length = 2 * Math.PI * radius;
  const circle = {
    cx: center,
    cy: center,
    r: radius,
    fill: 'none',
    strokeWidth: STROKE,
  };
  return (
    <Svg width={size} height={size}>
      <Circle {...circle} stroke={colors.deepLine} />
      {percent > 0 && (
        <Circle
          {...circle}
          stroke={colors.onDeep}
          strokeLinecap="round"
          strokeDasharray={`${(length * percent) / 100} ${length}`}
          transform={`rotate(-90 ${center} ${center})`}
        />
      )}
    </Svg>
  );
};
