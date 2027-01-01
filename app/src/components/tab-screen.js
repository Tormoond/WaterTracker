import { useIsFocused } from 'expo-router';
import { useState } from 'react';
import { Platform, RefreshControl, StyleSheet, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/theme-context';
import { GAP, HEADER, MAX_WIDTH, TAB_BAR } from '../theme';
import { Fade } from './fade';
import { Header } from './header';

// Каркас вкладки. Вміст гортається під шапкою й під панеллю вкладок.
// onRefresh — оновити, коли потягнули вниз; ref отримує прокрутку
export const TabScreen = ({ ref, title, onRefresh, children }) => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  // телефон сам ховає неактивну вкладку, а браузер — ні
  const isHidden = !useIsFocused() && Platform.OS === 'web';
  const [isRefreshing, setIsRefreshing] = useState(false);
  const refresh = async () => {
    setIsRefreshing(true);
    await onRefresh();
    setIsRefreshing(false);
  };

  // Угорі шапка прозора, а щойно під неї заходить вміст — отримує тло
  const scrolled = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler(({ contentOffset }) => {
    scrolled.value = contentOffset.y;
  });
  const barStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrolled.value, [0, 24], [0, 1], 'clamp'),
  }));

  const top = insets.top + HEADER;
  const bottom = insets.bottom + TAB_BAR.gap + TAB_BAR.height;
  return (
    <View style={{ flex: 1, display: isHidden ? 'none' : 'flex' }}>
      <Animated.ScrollView
        ref={ref}
        onScroll={onScroll}
        scrollEventThrottle={16}
        scrollIndicatorInsets={{ top: HEADER, bottom: bottom - insets.bottom }}
        refreshControl={
          onRefresh && (
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={refresh}
              progressViewOffset={top}
              tintColor={colors.accent}
              colors={[colors.accent]}
            />
          )
        }
        contentContainerStyle={{
          width: '100%',
          maxWidth: MAX_WIDTH,
          alignSelf: 'center',
          paddingTop: top + 12,
          paddingHorizontal: GAP,
          paddingBottom: bottom + 24,
        }}
      >
        {children}
      </Animated.ScrollView>
      <View style={{ position: 'absolute', top: 0, right: 0, left: 0 }}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: colors.background },
            barStyle,
          ]}
        />
        <Header title={title} />
      </View>
      <Fade height={bottom + 12} />
    </View>
  );
};
