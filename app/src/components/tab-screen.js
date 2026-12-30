import { useIsFocused } from 'expo-router';
import { useState } from 'react';
import { Platform, RefreshControl, ScrollView, View } from 'react-native';
import { useTheme } from '../context/theme-context';
import { GAP, MAX_WIDTH } from '../theme';
import { Header } from './header';

// Каркас вкладки: шапка й вміст, який гортається.
// onRefresh — оновити, коли потягнули вниз; ref отримує прокрутку
export const TabScreen = ({ ref, title, onRefresh, children }) => {
  const { colors } = useTheme();
  // телефон сам ховає неактивну вкладку, а браузер — ні
  const isHidden = !useIsFocused() && Platform.OS === 'web';
  const [isRefreshing, setIsRefreshing] = useState(false);
  const refresh = async () => {
    setIsRefreshing(true);
    await onRefresh();
    setIsRefreshing(false);
  };
  return (
    <View style={{ flex: 1, display: isHidden ? 'none' : 'flex' }}>
      <Header title={title} />
      <ScrollView
        ref={ref}
        refreshControl={
          onRefresh && (
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={refresh}
              tintColor={colors.accent}
              colors={[colors.accent]}
            />
          )
        }
        contentContainerStyle={{
          width: '100%',
          maxWidth: MAX_WIDTH,
          alignSelf: 'center',
          paddingTop: 12,
          paddingHorizontal: GAP,
          paddingBottom: 32,
        }}
      >
        {children}
      </ScrollView>
    </View>
  );
};
