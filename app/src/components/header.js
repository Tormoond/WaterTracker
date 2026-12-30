import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/theme-context';
import { GAP, HEADER } from '../theme';
import { AppText } from './app-text';
import { IconButton } from './button';
import { Logo } from './logo';

const NAME = {
  size: 18,
  line: 19,
  weight: 700,
  style: { letterSpacing: -0.36 },
};

// title — назва екрана; без неї — логотип. onBack додає кнопку «Назад»
export const Header = ({ title, onBack }) => {
  const insets = useSafeAreaInsets();
  const { name, toggle } = useTheme();
  return (
    <View
      style={{
        height: HEADER + insets.top,
        paddingTop: insets.top,
        paddingLeft: onBack ? 6 : GAP,
        paddingRight: GAP - 10,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
      }}
    >
      {onBack && (
        <IconButton
          name="chevron-left"
          label="Back"
          size={20}
          onPress={onBack}
        />
      )}
      {title ? (
        <AppText
          size={onBack ? 22 : 28}
          line={onBack ? 28 : 34}
          weight={700}
          role="heading"
          numberOfLines={1}
          style={{ flex: 1 }}
        >
          {title}
        </AppText>
      ) : (
        <View
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <Logo size={44} />
          <AppText {...NAME}>
            {'Tracker\n'}
            <AppText {...NAME} color="actionStrong">
              of Water
            </AppText>
          </AppText>
        </View>
      )}
      <IconButton
        name={name === 'dark' ? 'sun' : 'moon'}
        label={name === 'dark' ? 'Light theme' : 'Dark theme'}
        size={24}
        onPress={toggle}
      />
    </View>
  );
};
