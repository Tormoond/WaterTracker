import { router } from 'expo-router';
import { View } from 'react-native';
import { AppText } from '../components/app-text';
import { Button } from '../components/button';
import { FormLink, GuestScreen } from '../components/guest-screen';
import { Bottle, Icon } from '../components/svg';
import { useStyles } from '../context/theme-context';
import { CURVE, RADIUS } from '../theme';

const BENEFITS = [
  ['calendar', 'Build a daily habit'],
  ['statistics', 'See your statistics'],
  ['tools', 'Set your own daily norma'],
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
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  reasons: {
    gap: 14,
    marginTop: 32,
    padding: 20,
    borderRadius: RADIUS.card,
    backgroundColor: colors.surface,
    ...CURVE,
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
    <GuestScreen>
      <View style={{ alignItems: 'center', marginBottom: 20 }} aria-hidden>
        <Bottle width={200} />
      </View>
      <AppText size={30} line={36} weight={700} role="heading">
        Water consumption tracker
      </AppText>
      <AppText size={18} line={26} color="note" style={{ marginTop: 8 }}>
        Record the water you drink and reach your norma every day
      </AppText>
      <View style={{ gap: 14, marginVertical: 24 }}>
        {BENEFITS.map(([icon, text]) => (
          <View key={icon} style={styles.row}>
            <Icon name={icon} size={28} />
            <AppText>{text}</AppText>
          </View>
        ))}
      </View>
      <Button title="Try tracker" onPress={() => router.navigate('/signup')} />
      <View style={{ marginTop: 8 }}>
        <FormLink
          text="Already have an account?"
          action="Sign in"
          onPress={() => router.navigate('/signin')}
        />
      </View>
      <View style={styles.reasons}>
        <AppText size={20} line={26} weight={700} role="heading">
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
