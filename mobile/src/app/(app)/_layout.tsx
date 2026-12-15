import { MaterialIcons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { colors } from '@/theme';

type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

const tabs: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Home', icon: 'home' },
  { name: 'checkin', title: 'Check-in', icon: 'favorite' },
  { name: 'exercise', title: 'Exercise', icon: 'directions-walk' },
  { name: 'learn', title: 'Learn', icon: 'menu-book' },
  { name: 'progress', title: 'Progress', icon: 'insights' },
  { name: 'profile', title: 'Profile', icon: 'person' },
];

export default function AppTabs() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.teal700,
        tabBarInactiveTintColor: colors.inkMuted,
        headerStyle: { backgroundColor: colors.surface },
        headerTitleStyle: { color: colors.teal900, fontWeight: '700' },
        headerShadowVisible: false,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, height: 64, paddingTop: 6, paddingBottom: 8 },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      }}
    >
      {tabs.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{ title: t.title, headerShown: t.name !== 'exercise', tabBarIcon: ({ color, size }) => <MaterialIcons name={t.icon} size={size} color={color as string} /> }}
        />
      ))}
    </Tabs>
  );
}
