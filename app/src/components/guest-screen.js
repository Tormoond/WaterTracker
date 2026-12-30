import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GAP, MAX_WIDTH, TAP } from '../theme';
import { AppText } from './app-text';
import { Background } from './background';
import { Header } from './header';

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
        <Header onBack={onBack} />
        <View
          style={{
            flexGrow: 1,
            width: '100%',
            maxWidth: MAX_WIDTH,
            alignSelf: 'center',
            paddingTop: 24,
            paddingHorizontal: GAP,
            paddingBottom: insets.bottom + 24,
          }}
        >
          {children}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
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
