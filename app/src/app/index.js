import { router } from 'expo-router';
import { View } from 'react-native';
import { AppText } from '../components/app-text';
import { Button } from '../components/button';
import { GuestScreen } from '../components/guest-screen';
import { Icon } from '../components/svg';
import { useStyles } from '../context/theme-context';
import { RADIUS } from '../theme';

const BENEFITS = [
  ['calendar', 'Habit drive'],
  ['statistics', 'View statistics'],
  ['tools', 'Personal rate setting'],
];

const REASONS = [
  'Supply of nutrients to all organs',
  'Providing oxygen to the lungs',
  'Maintaining the work of the heart',
  'Release of processed substances',
  'Ensuring the stability of the internal environment',
  'Maintaining within the normal temperature',
  'Maintaining an immune system capable of resisting disease',
];

const createStyles = colors => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  reasons: {
    gap: 16,
    marginTop: 40,
    paddingVertical: 24,
    paddingHorizontal: 16,
    borderRadius: RADIUS,
    backgroundColor: colors.surface,
    boxShadow: colors.shadowPanel,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
});

export default function WelcomeScreen() {
  const styles = useStyles(createStyles);
  return (
    <GuestScreen hasWaves>
      <AppText size={28} line={32} weight={700} role="heading">
        Water consumption tracker
      </AppText>
      <AppText size={24} line={30} style={{ marginTop: 16 }}>
        Record daily water intake and track
      </AppText>
      <AppText size={18} weight={500} style={{ marginTop: 24 }}>
        Tracker Benefits
      </AppText>
      <View style={{ gap: 16, marginVertical: 12 }}>
        {BENEFITS.map(([icon, text]) => (
          <View key={icon} style={styles.row}>
            <Icon name={icon} size={32} />
            <AppText>{text}</AppText>
          </View>
        ))}
      </View>
      <Button
        title="Try tracker"
        onPress={() => router.navigate('/signup')}
        style={{ marginTop: 12 }}
      />
      <View style={styles.reasons}>
        <AppText size={18} weight={500}>
          Why drink water
        </AppText>
        {REASONS.map(text => (
          <View key={text} style={styles.row}>
            <View style={styles.dot} />
            <AppText style={{ flex: 1 }}>{text}</AppText>
          </View>
        ))}
      </View>
    </GuestScreen>
  );
}
