import { router, usePathname } from 'expo-router';
import { KeyboardAvoidingView, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GAP, MAX_WIDTH } from '../theme';
import { AppText } from './app-text';
import { Background } from './background';
import { Header } from './header';
import { Icon } from './svg';

// Спільний каркас екранів до входу
export const GuestScreen = ({ hasWaves, children }) => {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1 }}
      >
        <Background hasWaves={hasWaves} />
        <Header>
          <Pressable
            role="link"
            aria-label="Sign in"
            hitSlop={8}
            onPress={() => {
              if (pathname !== '/signin') router.navigate('/signin');
            }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
          >
            <AppText color="accent">Sign in</AppText>
            <Icon name="user" size={28} color="main" />
          </Pressable>
        </Header>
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
