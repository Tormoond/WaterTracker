import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GAP, HEADER, MAX_WIDTH, TAP } from '../theme';
import { useTheme } from '../context/theme-context';
import { AnimatedBottle } from './animated-bottle';
import { AppText } from './app-text';
import { Background } from './background';
import { Header } from './header';
import { getShore, Scene, SceneFront } from './scene';

const PADDING = 24; // над вмістом і під ним

// Спільний каркас екранів до входу
export const GuestScreen = ({ onBack, children }) => {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1 }}
      >
        <Background />
        {/* над небом, яке починається з самого верху екрана */}
        <View style={{ zIndex: 1 }}>
          <Header onBack={onBack} />
        </View>
        <View
          style={{
            flexGrow: 1,
            width: '100%',
            maxWidth: MAX_WIDTH,
            alignSelf: 'center',
            paddingTop: PADDING,
            paddingHorizontal: GAP,
            paddingBottom: insets.bottom + PADDING,
          }}
        >
          {children}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

// Повна пляшка в мальованому морі. На першому екрані вона падає у воду,
// а isGround — унизу екрана, під формою, — спокійно стоїть
export const GuestHero = ({ width, isGround = false }) => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const shore = getShore(width) + (isGround ? insets.bottom : 0);
  const side = Math.max(window.width - MAX_WIDTH, 0) / 2 + GAP;
  const place = isGround
    ? {
        flexGrow: 1,
        justifyContent: 'flex-end',
        minHeight: width * 1.25,
        marginBottom: -(insets.bottom + PADDING),
      }
    : { marginBottom: 28 };
  return (
    <View
      style={[{ alignItems: 'center', paddingBottom: shore }, place]}
      aria-hidden
    >
      <Scene
        bottle={width}
        shore={shore}
        isGround={isGround}
        style={{
          top: isGround ? 0 : -(insets.top + HEADER + PADDING),
          right: -side,
          bottom: 0,
          left: -side,
        }}
      />
      <AnimatedBottle width={width} percent={100} isCalm={isGround} />
      <SceneFront
        bottle={width}
        shore={shore}
        color={isGround ? colors.sea : colors.background}
        style={{ right: -side, left: -side }}
      />
    </View>
  );
};

// «New here? Sign up»: перехід до іншої форми під основною кнопкою
export const FormLink = ({ text, action, onPress }) => (
  <Pressable
    role="link"
    aria-label={action}
    onPress={onPress}
    style={({ pressed }) => ({
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      minHeight: TAP,
      opacity: pressed ? 0.5 : 1,
    })}
  >
    {text && <AppText color="note">{text}</AppText>}
    <AppText weight={500} color="action">
      {action}
    </AppText>
  </Pressable>
);
