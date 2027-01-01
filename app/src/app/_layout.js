import { Rubik_400Regular } from '@expo-google-fonts/rubik/400Regular';
import { Rubik_500Medium } from '@expo-google-fonts/rubik/500Medium';
import { Rubik_700Bold } from '@expo-google-fonts/rubik/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { AnimatedBottle } from '../components/animated-bottle';
import { AppText } from '../components/app-text';
import { Button } from '../components/button';
import { AuthProvider, useAuth } from '../context/auth-context';
import { ThemeProvider, useTheme } from '../context/theme-context';
import { ToastProvider } from '../context/toast-context';

SplashScreen.preventAutoHideAsync();

const SLOW_AFTER = 3000;

// Без onRetry — ще чекаємо на сервер
const Connection = ({ text, onRetry }) => {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 24,
        padding: 20,
        backgroundColor: colors.background,
      }}
    >
      <AnimatedBottle width={218} percent={100} isCalm />
      <AppText size={18} weight={500} style={{ textAlign: 'center' }}>
        {text}
      </AppText>
      {onRetry && (
        <Button title="Try again" onPress={onRetry} style={{ minWidth: 200 }} />
      )}
    </View>
  );
};

const Screens = () => {
  const { name, colors, isReady } = useTheme();
  const { user, status, restore } = useAuth();
  const [areFontsLoaded, fontError] = useFonts({
    Rubik_400Regular,
    Rubik_500Medium,
    Rubik_700Bold,
  });

  const [isSlow, setIsSlow] = useState(false);
  const isStarting = !isReady || !(areFontsLoaded || fontError);
  const isWaiting = !isStarting && status === 'loading' && isSlow;
  const isLoading = isStarting || status === 'loading';

  useEffect(() => {
    if (!isLoading || isWaiting) SplashScreen.hide();
  }, [isLoading, isWaiting]);

  useEffect(() => {
    if (status !== 'loading') return undefined;
    const timer = setTimeout(() => setIsSlow(true), SLOW_AFTER);
    return () => {
      clearTimeout(timer);
      setIsSlow(false);
    };
  }, [status]);

  if (isWaiting) {
    return (
      <>
        <StatusBar style={name === 'dark' ? 'light' : 'dark'} />
        <Connection text="Waking up the server. It can take about a minute" />
      </>
    );
  }

  // Порожній екран кольору теми: під час запуску його закриває заставка
  if (isLoading) {
    return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  }

  return (
    <>
      <StatusBar style={name === 'dark' ? 'light' : 'dark'} />
      {status === 'offline' ? (
        <Connection text="No connection to the server" onRetry={restore} />
      ) : (
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          {/* redirectTo: інакше Expo Router сам вибирає, який екран показати */}
          <Stack.Protected guard={!user} redirectTo="(tabs)">
            <Stack.Screen name="index" />
            <Stack.Screen name="signin" />
            <Stack.Screen name="signup" />
            <Stack.Screen name="reset" />
          </Stack.Protected>
          <Stack.Protected guard={Boolean(user)} redirectTo="index">
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="day" />
          </Stack.Protected>
        </Stack>
      )}
    </>
  );
};

export default function RootLayout() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <Screens />
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
