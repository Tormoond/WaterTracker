import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GAP, HEADER, MAX_WIDTH, TAP } from '../theme';
import { AppText } from './app-text';
import { Background } from './background';
import { Header } from './header';
import { Scene } from './scene';
import { Bottle } from './svg';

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

// Повна пляшка, а за нею сонце. isGround — унизу екрана, під формою
export const GuestHero = ({ width, isGround = false }) => {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const side = Math.max(window.width - MAX_WIDTH, 0) / 2 + GAP;
  const place = isGround
    ? {
        flexGrow: 1,
        justifyContent: 'flex-end',
        minHeight: width * 1.25,
        marginBottom: -(insets.bottom + PADDING),
        paddingBottom: insets.bottom + 12,
      }
    : { marginBottom: 28, paddingBottom: 12 };
  return (
    <View style={[{ alignItems: 'center' }, place]} aria-hidden>
      <Scene
        bottle={width}
        lift={isGround ? insets.bottom : 0}
        isGround={isGround}
        style={{
          top: isGround ? 0 : -(insets.top + HEADER + PADDING),
          right: -side,
          bottom: 0,
          left: -side,
        }}
      />
      {/* у браузері без обгортки пляшка опинилася б під небом */}
      <View>
        <Bottle width={width} />
      </View>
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
