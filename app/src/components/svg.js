import { SvgXml } from 'react-native-svg';
import { icons } from '../assets/svg';
import { useTheme } from '../context/theme-context';

export const Icon = ({ name, size = 24, color = 'accent' }) => {
  const { colors } = useTheme();
  return (
    <SvgXml
      xml={icons[name]}
      width={size}
      height={size}
      color={colors[color]}
      style={{ flexShrink: 0 }}
    />
  );
};
