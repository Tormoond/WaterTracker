import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/theme-context';
import { GAP } from '../theme';
import { AppText } from './app-text';
import { IconButton } from './button';
import { Icon } from './svg';

export const HEADER_HEIGHT = 56;

// children — права частина: «Sign in» для гостя або меню користувача
export const Header = ({ children }) => {
  const insets = useSafeAreaInsets();
  const { name, toggle } = useTheme();
  return (
    <View
      style={{
        height: HEADER_HEIGHT + insets.top,
        paddingTop: insets.top,
        paddingHorizontal: GAP,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Icon name="logo" size={48} />
        <AppText size={12} line={14} weight={700} color="accent">
          {'TRACKER\nOF WATER'}
        </AppText>
      </View>
      <View
        style={{
          flexShrink: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <IconButton
          name={name === 'dark' ? 'sun' : 'moon'}
          label={name === 'dark' ? 'Light theme' : 'Dark theme'}
          onPress={toggle}
        />
        {children}
      </View>
    </View>
  );
};
