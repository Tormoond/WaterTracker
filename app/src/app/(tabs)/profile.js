import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { AppText } from '../../components/app-text';
import { Avatar } from '../../components/avatar';
import { Icon } from '../../components/svg';
import { TabScreen } from '../../components/tab-screen';
import { useAuth } from '../../context/auth-context';
import { useStyles } from '../../context/theme-context';
import { formatLiters } from '../../helpers/format';
import { usePrivacy } from '../../helpers/use-privacy';
import { AccountModal } from '../../modals/account-modal';
import { ConfirmModal } from '../../modals/confirm-modal';
import { NormaModal } from '../../modals/norma-modal';
import { PasswordModal } from '../../modals/password-modal';
import { ProfileModal } from '../../modals/profile-modal';
import { CURVE, RADIUS } from '../../theme';

const createStyles = colors => ({
  person: { alignItems: 'center', gap: 4, paddingTop: 12, paddingBottom: 28 },
  list: {
    overflow: 'hidden',
    borderRadius: RADIUS.card,
    backgroundColor: colors.surface,
    ...CURVE,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 16,
  },
  line: { borderTopWidth: 1, borderTopColor: colors.border },
  pressed: { backgroundColor: colors.well },
});

const Row = ({ icon, title, value, color = 'action', isFirst, onPress }) => {
  const styles = useStyles(createStyles);
  const isDanger = color === 'danger';
  return (
    <Pressable
      role="button"
      aria-label={value ? `${title}, ${value}` : title}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        !isFirst && styles.line,
        pressed && styles.pressed,
      ]}
    >
      <Icon name={icon} size={22} color={color} />
      <AppText
        weight={500}
        color={isDanger ? 'danger' : 'main'}
        style={{ flex: 1 }}
      >
        {title}
      </AppText>
      {value && <AppText color="note">{value}</AppText>}
      {!isDanger && <Icon name="chevron-right" size={14} color="note" />}
    </Pressable>
  );
};

export default function ProfileScreen() {
  const styles = useStyles(createStyles);
  const { user, signOut } = useAuth();
  const openPrivacy = usePrivacy();
  const [modal, setModal] = useState(null);

  if (!user) return null; // щойно вийшли, екран уже закривається
  const close = () => setModal(null);

  return (
    <View style={{ flex: 1 }}>
      <TabScreen title="Profile">
        <View style={styles.person}>
          <Avatar
            name={user.name}
            avatar={user.avatar}
            size={88}
            color="surface"
          />
          <AppText
            size={22}
            line={28}
            weight={700}
            style={{ marginTop: 8, textAlign: 'center' }}
          >
            {user.name}
          </AppText>
          <AppText color="note" style={{ textAlign: 'center' }} selectable>
            {user.email}
          </AppText>
        </View>
        <View style={styles.list}>
          <Row
            isFirst
            icon="drop"
            title="Daily norma"
            value={formatLiters(user.norma)}
            onPress={() => setModal('norma')}
          />
          <Row
            icon="edit"
            title="Edit profile"
            onPress={() => setModal('profile')}
          />
          <Row
            icon="lock"
            title="Change password"
            onPress={() => setModal('password')}
          />
        </View>
        <View style={[styles.list, { marginTop: 16 }]}>
          <Row
            isFirst
            icon="shield"
            title="Privacy policy"
            onPress={openPrivacy}
          />
        </View>
        <View style={[styles.list, { marginTop: 16 }]}>
          <Row
            isFirst
            icon="logout"
            title="Log out"
            color="danger"
            onPress={() => setModal('logout')}
          />
          <Row
            icon="trash"
            title="Delete account"
            color="danger"
            onPress={() => setModal('account')}
          />
        </View>
      </TabScreen>

      {modal === 'norma' && <NormaModal onClose={close} />}
      {modal === 'profile' && <ProfileModal onClose={close} />}
      {modal === 'password' && <PasswordModal onClose={close} />}
      {modal === 'account' && <AccountModal onClose={close} />}
      {modal === 'logout' && (
        <ConfirmModal
          title="Log out"
          text="Do you really want to leave?"
          action="Log out"
          onClose={close}
          onConfirm={signOut}
        />
      )}
    </View>
  );
}
