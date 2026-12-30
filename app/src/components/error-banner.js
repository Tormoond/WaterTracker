import { View } from 'react-native';
import { useStyles } from '../context/theme-context';
import { CURVE, RADIUS } from '../theme';
import { AppText } from './app-text';

const createStyles = colors => ({
  banner: {
    marginBottom: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: RADIUS.control,
    backgroundColor: colors.background,
    ...CURVE,
  },
});

export const ErrorBanner = ({ children }) => {
  const styles = useStyles(createStyles);
  if (!children) return null;
  return (
    <View style={styles.banner} role="alert">
      <AppText color="danger">{children}</AppText>
    </View>
  );
};
