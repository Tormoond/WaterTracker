import { Tabs } from 'expo-router/js-tabs';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Background } from '../../components/background';
import { Icon } from '../../components/svg';
import { useTheme } from '../../context/theme-context';

const TABS = [
  { name: 'home', title: 'Today', icon: 'drop' },
  { name: 'history', title: 'History', icon: 'history' },
  { name: 'profile', title: 'Profile', icon: 'profile' },
];

export default function TabsLayout() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Background />
      <Tabs
        screenOptions={{
          headerShown: false,
          // бульбашки одні на всі вкладки, тож екрани прозорі
          sceneStyle: { backgroundColor: 'transparent' },
          tabBarHideOnKeyboard: true,
          tabBarActiveTintColor: colors.action,
          tabBarInactiveTintColor: colors.note,
          tabBarStyle: {
            height: 60 + insets.bottom,
            paddingTop: 4,
            backgroundColor: colors.background,
            borderTopColor: colors.border,
          },
          tabBarLabelStyle: {
            fontFamily: 'Roboto_500Medium',
            fontSize: 12,
            lineHeight: 16,
          },
        }}
      >
        {TABS.map(({ name, title, icon }) => (
          <Tabs.Screen
            key={name}
            name={name}
            options={{
              title,
              tabBarIcon: ({ focused }) => (
                <Icon name={icon} color={focused ? 'action' : 'note'} />
              ),
            }}
          />
        ))}
      </Tabs>
    </View>
  );
}
