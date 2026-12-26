import { useMemo } from 'react';
import { SvgXml } from 'react-native-svg';
import { bottleLayers, decor, icons } from '../assets/svg';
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

// {accent} у малюнку -> колір теми
const ThemedSvg = ({ source, ...props }) => {
  const { colors } = useTheme();
  const xml = useMemo(
    () => source.replace(/\{(\w+)\}/g, (_, key) => colors[key]),
    [source, colors]
  );
  return <SvgXml xml={xml} {...props} />;
};

export const Decor = ({ name, ...props }) => (
  <ThemedSvg source={decor[name]} {...props} />
);

export const BottleLayer = ({ name, ...props }) => (
  <ThemedSvg source={bottleLayers[name]} {...props} />
);

export const Bottle = ({ width }) => (
  <Decor name="bottle" width={width} height={(width * 548) / 574} />
);
