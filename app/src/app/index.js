import { router } from 'expo-router';
import { useWindowDimensions, View } from 'react-native';
import { AppText } from '../components/app-text';
import { Button } from '../components/button';
import { FormLink, GuestHero, GuestScreen } from '../components/guest-screen';
import { Icon } from '../components/svg';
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
  benefit: {
    padding: 10,
    borderRadius: RADIUS.full,
    backgroundColor: colors.surface,
  },
  reasons: {
    gap: 14,
    marginTop: 32,
    padding: 20,
    borderRadius: RADIUS.card,
    backgroundColor: colors.surface,
    ...CURVE,
  },
  // сонечко замість крапки
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.done,
  },
});

export default function WelcomeScreen() {
  const styles = useStyles(createStyles);
  const { height } = useWindowDimensions();
  // на низькому екрані пляшка менша, щоб кнопку було видно без прокрутки
  const bottle = Math.round(Math.min(Math.max(height * 0.3, 150), 230));
  return (
    <GuestScreen>
      <GuestHero width={bottle} />
      <AppText size={34} line={40} weight={700} role="heading">
        Water consumption tracker
      </AppText>
      <AppText size={18} line={26} color="note" style={{ marginTop: 12 }}>
        Record the water you drink and reach your norma every day
      </AppText>
      <View style={{ gap: 8, marginTop: 24 }}>
        <Button
          title="Try tracker"
          onPress={() => router.navigate('/signup')}
        />
        <FormLink
          text="Already have an account?"
          action="Sign in"
          onPress={() => router.navigate('/signin')}
        />
      </View>
      <View style={{ gap: 12, marginTop: 16 }}>
        {BENEFITS.map(([icon, text]) => (
          <View key={icon} style={styles.row}>
            <View style={styles.benefit}>
              <Icon name={icon} />
            </View>
            <AppText weight={500} style={{ flex: 1 }}>
              {text}
            </AppText>
          </View>
        ))}
      </View>
      <View style={styles.reasons}>
        <AppText size={22} line={28} weight={700} role="heading">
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
