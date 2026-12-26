import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { deleteEntry } from '../api';
import { AppText } from '../components/app-text';
import { Background } from '../components/background';
import { IconButton } from '../components/button';
import { ErrorBanner } from '../components/error-banner';
import { useStyles } from '../context/theme-context';
import { formatDate, formatLiters } from '../helpers/format';
import { useDay } from '../helpers/use-day';
import { ConfirmModal } from '../modals/confirm-modal';
import { WaterModal } from '../modals/water-modal';
import { Entries } from '../sections/entries';
import { GAP, MAX_WIDTH, RADIUS } from '../theme';

const createStyles = colors => ({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 56,
    paddingHorizontal: GAP - 6,
  },
  summary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.surface,
    borderRadius: RADIUS,
    backgroundColor: colors.background,
    boxShadow: colors.shadowCard,
  },
  panel: {
    paddingVertical: 24,
    paddingHorizontal: 12,
    borderRadius: RADIUS,
    backgroundColor: colors.surface,
    boxShadow: colors.shadowPanel,
  },
});

const Value = ({ label, value }) => (
  <View style={{ flexShrink: 1, gap: 4 }}>
    <AppText size={14}>{label}</AppText>
    <AppText size={20} weight={700} color="accent">
      {value}
    </AppText>
  </View>
);

const Day = ({ date }) => {
  const styles = useStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { day, error, reload } = useDay(date);
  const [modal, setModal] = useState(null); // { name, entry }

  const close = () => setModal(null);
  const closeAndReload = () => {
    close();
    reload();
  };
  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace('/home');

  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <Background />
      <View style={styles.top}>
        <IconButton
          name="chevron-left"
          label="Back"
          size={20}
          onPress={goBack}
        />
        <AppText size={24} line={30} weight={500} role="heading">
          {formatDate(date)}
        </AppText>
      </View>
      <ScrollView
        contentContainerStyle={{
          width: '100%',
          maxWidth: MAX_WIDTH,
          alignSelf: 'center',
          paddingTop: 12,
          paddingHorizontal: GAP,
          paddingBottom: insets.bottom + 40,
        }}
      >
        <ErrorBanner>{error}</ErrorBanner>
        {day && (
          <>
            <View style={styles.summary}>
              <Value label="Drunk" value={formatLiters(day.total)} />
              <Value label="Daily norma" value={formatLiters(day.norma)} />
              <Value label="Fulfilled" value={`${day.percent}%`} />
            </View>
            <View style={styles.panel}>
              <Entries
                title="Water"
                entries={day.entries}
                onAdd={() => setModal({ name: 'water' })}
                onEdit={entry => setModal({ name: 'water', entry })}
                onDelete={entry => setModal({ name: 'delete', entry })}
              />
            </View>
          </>
        )}
      </ScrollView>

      {modal?.name === 'water' && (
        <WaterModal
          date={date}
          entry={modal.entry}
          onClose={close}
          onSaved={closeAndReload}
        />
      )}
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
    </View>
  );
};

// Записи будь-якого дня з календаря: /day?date=2026-12-05
export default function DayScreen() {
  const { date } = useLocalSearchParams();
  const isDate = /^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(date ?? '');
  return isDate ? <Day date={date} /> : <Redirect href="/home" />;
}
