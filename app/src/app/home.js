import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { deleteEntry } from '../api';
import { Background } from '../components/background';
import { ErrorBanner } from '../components/error-banner';
import { Header } from '../components/header';
import { UserMenuList, UserMenuToggle } from '../components/user-menu';
import { useAuth } from '../context/auth-context';
import { useStyles, useTheme } from '../context/theme-context';
import { addWater, reduceWater } from '../helpers/change-total';
import { getDateKey } from '../helpers/format';
import { useWater } from '../helpers/use-water';
import { ConfirmModal } from '../modals/confirm-modal';
import { NormaModal } from '../modals/norma-modal';
import { SettingModal } from '../modals/setting-modal';
import { WaterModal } from '../modals/water-modal';
import { Daily } from '../sections/daily';
import { Entries } from '../sections/entries';
import { Month } from '../sections/month';
import { GAP, MAX_WIDTH, RADIUS } from '../theme';

const createStyles = colors => ({
  panel: {
    gap: 24,
    marginTop: 40,
    paddingVertical: 24,
    paddingHorizontal: 12,
    borderRadius: RADIUS,
    backgroundColor: colors.surface,
    boxShadow: colors.shadowPanel,
  },
});

export default function HomeScreen() {
  const styles = useStyles(createStyles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { user, signOut } = useAuth();
  const { month, setMonth, day, days, error, reload } = useWater();
  const scrollRef = useRef(null);
  const finishReduce = useRef(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [fallKey, setFallKey] = useState(0);
  const [saveError, setSaveError] = useState('');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [modal, setModal] = useState(null); // { name, entry, total }

  if (!user) return null; // щойно вийшли, екран уже закривається

  const open = (name, entry) => {
    setIsMenuOpen(false);
    setModal({ name, entry });
  };
  const close = () => setModal(null);
  const closeAndReload = () => {
    close();
    reload();
  };
  const refresh = async () => {
    setIsRefreshing(true);
    setSaveError('');
    await reload();
    setIsRefreshing(false);
    setFallKey(key => key + 1);
  };

  // Бігунок під пляшкою: праворуч — додаємо воду, ліворуч — питаємо,
  // чи зменшити
  const changeTotal = async total => {
    setSaveError('');
    // Уже настав новий день, а на екрані ще вчорашній
    if (day.date !== getDateKey()) {
      await reload();
      return;
    }
    if (total < day.total) {
      setModal({ name: 'reduce', total });
      await new Promise(resolve => {
        finishReduce.current = resolve;
      });
      return;
    }
    try {
      await addWater(total - day.total);
    } catch (problem) {
      setSaveError(problem.message);
    }
    await reload();
  };
  const closeReduce = () => {
    close();
    finishReduce.current?.();
  };

  return (
    <View style={{ flex: 1 }}>
      <Background />
      <Header>
        <UserMenuToggle
          user={user}
          isOpen={isMenuOpen}
          onPress={() => setIsMenuOpen(!isMenuOpen)}
        />
      </Header>
      <ScrollView
        ref={scrollRef}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refresh}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
        contentContainerStyle={{
          width: '100%',
          maxWidth: MAX_WIDTH,
          alignSelf: 'center',
          paddingTop: 16,
          paddingHorizontal: GAP,
          paddingBottom: insets.bottom + 40,
        }}
      >
        <ErrorBanner>
          {error ? `${error}. Pull down to refresh` : saveError}
        </ErrorBanner>
        <Daily
          norma={user.norma}
          day={day}
          hasError={Boolean(error)}
          fallKey={fallKey}
          onEditNorma={() => open('norma')}
          onAdd={() => open('water')}
          onChangeTotal={changeTotal}
          // воду могли додати знизу екрана — піднімаємося до пляшки
          onGoal={() => scrollRef.current?.scrollTo({ y: 0 })}
        />
        <View style={styles.panel}>
          <Entries
            title="Today"
            entries={day?.entries ?? []}
            onAdd={() => open('water')}
            onEdit={entry => open('water', entry)}
            onDelete={entry => open('delete', entry)}
          />
          <Month
            month={month}
            days={days}
            onChangeMonth={setMonth}
            onEditDay={date =>
              router.navigate({ pathname: '/day', params: { date } })
            }
          />
        </View>
      </ScrollView>

      {isMenuOpen && (
        <UserMenuList onClose={() => setIsMenuOpen(false)} onSelect={open} />
      )}
      {modal?.name === 'water' && (
        <WaterModal
          entry={modal.entry}
          onClose={close}
          onSaved={closeAndReload}
        />
      )}
      {modal?.name === 'norma' && (
        <NormaModal onClose={close} onSaved={closeAndReload} />
      )}
      {modal?.name === 'setting' && <SettingModal onClose={close} />}
      {modal?.name === 'delete' && (
        <ConfirmModal
          title="Delete entry"
          text="Are you sure you want to delete the entry?"
          action="Delete"
          onClose={close}
          onConfirm={async () => {
            await deleteEntry(modal.entry.id);
            closeAndReload();
          }}
        />
      )}
      {modal?.name === 'reduce' && (
        <ConfirmModal
          title="Reduce water"
          text={`Reduce today's water by ${day.total - modal.total} ml? The latest entries will change.`}
          action="Reduce"
          onClose={closeReduce}
          onConfirm={async () => {
            try {
              await reduceWater(day.entries, day.total - modal.total);
            } finally {
              await reload();
            }
            closeReduce();
          }}
        />
      )}
      {modal?.name === 'logout' && (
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
