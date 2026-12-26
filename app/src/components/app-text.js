import { Text } from 'react-native';
import { useTheme } from '../context/theme-context';

const FONTS = {
  400: 'Roboto_400Regular',
  500: 'Roboto_500Medium',
  700: 'Roboto_700Bold',
};

// color — назва кольору з theme.js. Системне збільшення шрифту працює,
// але до 1.3, щоб не розвалювалися календар і кнопки
export const AppText = ({
  size = 16,
  weight = 400,
  color = 'main',
  line,
  style,
  ...props
}) => {
  const { colors } = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={1.3}
      style={[
        {
          fontFamily: FONTS[weight],
          fontSize: size,
          lineHeight: line ?? Math.round(size * 1.25),
          color: colors[color],
        },
        style,
      ]}
      {...props}
    />
  );
};
