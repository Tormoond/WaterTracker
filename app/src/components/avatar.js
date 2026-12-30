import { Image, View } from 'react-native';
import { useTheme } from '../context/theme-context';
import { AppText } from './app-text';

// color — тло, поки немає фото
export const Avatar = ({ name, avatar, size = 28, color = 'border' }) => {
  const { colors } = useTheme();
  const shape = { width: size, height: size, borderRadius: size / 2 };
  if (avatar) return <Image source={{ uri: avatar }} style={shape} alt="" />;
  return (
    <View
      style={[
        shape,
        {
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors[color],
        },
      ]}
    >
      <AppText
        size={Math.round(size * 0.45)}
        weight={500}
        color="actionStrong"
        allowFontScaling={false}
      >
        {[...name][0]?.toUpperCase()}
      </AppText>
    </View>
  );
};
