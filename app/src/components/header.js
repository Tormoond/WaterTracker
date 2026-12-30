import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/theme-context';
import { GAP } from '../theme';
import { AppText } from './app-text';
import { IconButton } from './button';
import { Icon } from './svg';

const HEIGHT = 56;

// title — назва екрана; без неї — логотип. onBack додає кнопку «Назад»
export const Header = ({ title, onBack }) => {
  const insets = useSafeAreaInsets();
  const { name, toggle } = useTheme();
  return (
    <View
      style={{
        height: HEIGHT + insets.top,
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
            gap: 4,
          }}
        >
          <Icon name="logo" size={48} />
          <AppText size={13} line={15} weight={700} color="action">
            {'TRACKER\nOF WATER'}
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
