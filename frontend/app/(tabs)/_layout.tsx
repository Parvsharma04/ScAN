import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fontSize, useTheme } from '@/theme';

type IconName = keyof typeof Ionicons.glyphMap;

const icon =
  (name: IconName) =>
  ({ color, size }: { color: string; size: number }) => <Ionicons name={name} color={color} size={size} />;

/** Three tabs: Pantry (home), Cook and Shop. */
export default function TabsLayout() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 66 + insets.bottom,
          paddingTop: 4,
          paddingBottom: 6 + insets.bottom,
        },
        tabBarLabelStyle: { fontSize: fontSize.secondary - 2, lineHeight: 16, fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="pantry" options={{ title: 'Pantry', tabBarIcon: icon('basket-outline') }} />
      <Tabs.Screen name="cook" options={{ title: 'Cook', tabBarIcon: icon('restaurant-outline') }} />
      <Tabs.Screen name="shop" options={{ title: 'Shop', tabBarIcon: icon('cart-outline') }} />
    </Tabs>
  );
}
