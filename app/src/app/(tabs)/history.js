import { router } from 'expo-router';
import { ErrorBanner } from '../../components/error-banner';
import { TabScreen } from '../../components/tab-screen';
import { useMonth } from '../../helpers/use-month';
import { Month } from '../../sections/month';

export default function HistoryScreen() {
  const { month, setMonth, days, isLoaded, error, reload } = useMonth();
  return (
    <TabScreen title="History" onRefresh={reload}>
      <ErrorBanner>{error && `${error}. Pull down to refresh`}</ErrorBanner>
      <Month
        month={month}
        days={days}
        isLoaded={isLoaded}
        onChangeMonth={setMonth}
        onEditDay={date =>
          router.navigate({ pathname: '/day', params: { date } })
        }
      />
    </TabScreen>
  );
}
