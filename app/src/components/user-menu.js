import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStyles } from '../context/theme-context';
import { GAP, RADIUS } from '../theme';
import { AppText } from './app-text';
import { Avatar } from './avatar';
import { HEADER_HEIGHT } from './header';
import { Icon } from './svg';

const createStyles = colors => ({
  toggle: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: { flexShrink: 1, maxWidth: 160 },
  list: {
    position: 'absolute',
    right: GAP,
    paddingVertical: 8,
    borderRadius: RADIUS,
    backgroundColor: colors.background,
    boxShadow: colors.shadowPopover,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 16,
  },
});

export const UserMenuToggle = ({ user, isOpen, onPress }) => {
  const styles = useStyles(createStyles);
  return (
    <Pressable
      role="button"
      aria-label={`Menu, ${user.name}`}
      aria-expanded={isOpen}
      hitSlop={8}
      onPress={onPress}
      style={styles.toggle}
    >
      <AppText numberOfLines={1} style={styles.name}>
        {user.name}
      </AppText>
      <Avatar {...user} />
      <Icon name="chevron-down" size={16} />
    </Pressable>
  );
};

// Малюється поверх усього екрана: дотик повз список його закриває
export const UserMenuList = ({ onClose, onSelect }) => {
  const styles = useStyles(createStyles);
  const insets = useSafeAreaInsets();
  const renderLink = (name, icon, title) => (
    <Pressable
      role="button"
      aria-label={title}
      onPress={() => onSelect(name)}
      style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}
    >
      <Icon name={icon} size={16} />
      <AppText color="accent">{title}</AppText>
    </Pressable>
  );
  return (
    <>
      <Pressable
        style={StyleSheet.absoluteFill}
        aria-label="Close menu"
        onPress={onClose}
      />
      <View style={[styles.list, { top: insets.top + HEADER_HEIGHT }]}>
        {renderLink('setting', 'settings', 'Setting')}
        {renderLink('logout', 'logout', 'Log out')}
      </View>
    </>
  );
};
