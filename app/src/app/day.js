import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { deleteEntry } from '../api';
import { AppText } from '../components/app-text';
import { Background } from '../components/background';
import { ErrorBanner } from '../components/error-banner';
import { Header } from '../components/header';
import { Skeleton } from '../components/skeleton';
import { useStyles } from '../context/theme-context';
import { formatDate, formatLiters } from '../helpers/format';
import { useDay } from '../helpers/use-day';
import { ConfirmModal } from '../modals/confirm-modal';
import { WaterModal } from '../modals/water-modal';
import { Entries } from '../sections/entries';
import { CURVE, GAP, MAX_WIDTH, RADIUS } from '../theme';

const createStyles = colors => ({
  summary: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 28,
    padding: 16,
    borderRadius: RADIUS.card,
    backgroundColor: colors.surface,
    ...CURVE,
  },
  value: { fontVariant: ['tabular-nums'] },
});

const Value = ({ label, value }) => {
  const styles = useStyles(createStyles);
  return (
    <View style={{ flex: 1, gap: 4 }}>
      <AppText size={13} color="note">
        {label}
      </AppText>
      {value ? (
        <AppText size={22} line={28} weight={700} style={styles.value}>
          {value}
        </AppText>
      ) : (
        <Skeleton width={56} height={20} style={{ marginVertical: 4 }} />
      )}
    </View>
  );
};

const Day = ({ date }) => {
  const styles = useStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { day, error, reload } = useDay(date);
  const [modal, setModal] = useState(null); // { name, entry }

  const close = () => setModal(null);
  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace('/home');

  return (
    <View style={{ flex: 1 }}>
      <Background />
      <Header title={formatDate(date)} onBack={goBack} />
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
        {(day || !error) && (
          <>
            <View style={styles.summary}>
              <Value label="Drunk" value={day && formatLiters(day.total)} />
              <Value
                label="Daily norma"
                value={day && formatLiters(day.norma)}
              />
              <Value label="Reached" value={day && `${day.percent}%`} />
            </View>
            <Entries
              title="Water"
              hint="Add the water you drank that day"
              entries={day?.entries}
              onAdd={() => setModal({ name: 'water' })}
              onEdit={entry => setModal({ name: 'water', entry })}
              onDelete={entry => setModal({ name: 'delete', entry })}
            />
          </>
        )}
      </ScrollView>

      {modal?.name === 'water' && (
        <WaterModal
          date={date}
          entry={modal.entry}
          onClose={close}
          onSaved={reload}
        />
      )}
      {modal?.name === 'delete' && (
        <ConfirmModal
          title="Delete entry"
          text="Are you sure you want to delete the entry?"
          action="Delete"
          onClose={close}
          onConfirm={async () => {
            try {
              await deleteEntry(modal.entry.id);
            } finally {
              await reload(); // запис уже могли видалити на іншому пристрої
            }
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
