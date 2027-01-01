import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../context/theme-context';

const fillParent = { width: '100%', height: '100%' };

// Плавний перехід згори вниз. stops: [[місце, колір, непрозорість]]
export const Gradient = ({ stops }) => {
  const id = useId();
  return (
    <Svg {...fillParent}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          {stops.map(([offset, color, opacity = 1]) => (
            <Stop
              key={offset}
              offset={offset}
              stopColor={color}
              stopOpacity={opacity}
            />
          ))}
        </LinearGradient>
      </Defs>
      <Rect {...fillParent} fill={`url(#${id})`} />
    </Svg>
  );
};

// Унизу екрана вміст розчиняється, а не визирає з-під панелі вкладок
export const Fade = ({ height }) => {
  const { colors } = useTheme();
  return (
    <View
      aria-hidden
      style={{
        position: 'absolute',
        right: 0,
        bottom: 0,
        left: 0,
        height,
        pointerEvents: 'none',
      }}
    >
      <Gradient
        stops={[
          ['0', colors.background, 0],
          ['0.8', colors.background],
        ]}
      />
    </View>
  );
};
