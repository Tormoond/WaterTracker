import { Tabs } from 'expo-router/js-tabs';
import { useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Background } from '../../components/background';
import { Icon } from '../../components/svg';
import { useTheme } from '../../context/theme-context';
import { FONT, RADIUS, TAB_BAR } from '../../theme';

const TABS = [
  { name: 'home', title: 'Today', icon: 'drop' },
  { name: 'history', title: 'History', icon: 'history' },
  { name: 'profile', title: 'Profile', icon: 'profile' },
];
const BAR_WIDTH = 420; // на планшеті панель не ширша
const BAR_PADDING = 6;

export default function TabsLayout() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Background />
      <Tabs
        screenOptions={{
          headerShown: false,
          // бульбашки одні на всі вкладки, тож екрани прозорі
          sceneStyle: { backgroundColor: 'transparent' },
          tabBarHideOnKeyboard: true,
          tabBarActiveTintColor: colors.actionStrong,
          tabBarInactiveTintColor: colors.note,
          tabBarActiveBackgroundColor: colors.border,
          // панель плаває над вмістом, вибрана вкладка — у світлій капсулі
          tabBarStyle: {
            position: 'absolute',
            bottom: insets.bottom + TAB_BAR.gap,
            height: TAB_BAR.height,
            marginHorizontal: Math.max(16, (width - BAR_WIDTH) / 2),
            paddingBottom: BAR_PADDING,
            paddingTop: BAR_PADDING,
            paddingHorizontal: BAR_PADDING,
            borderTopWidth: 0,
            borderRadius: RADIUS.full,
            backgroundColor: colors.surface,
            boxShadow: colors.shadowPopover,
            elevation: 0,
          },
          tabBarItemStyle: { borderRadius: RADIUS.full, overflow: 'hidden' },
          tabBarLabelStyle: {
            fontFamily: FONT[500],
            fontSize: 12,
            lineHeight: 14,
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
                <Icon name={icon} color={focused ? 'actionStrong' : 'note'} />
              ),
            }}
          />
        ))}
      </Tabs>
    </View>
  );
}
