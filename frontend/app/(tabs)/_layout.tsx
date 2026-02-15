import { Tabs } from 'expo-router';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeStore } from '@/stores/theme-store';
import { spacing, radius, shadows } from '@/theme/spacing';
import { ThemeColors } from '@/theme/types';
import { useMemo } from 'react';

export default function TabsLayout() {
    const { colors } = useThemeStore();
    const styles = useMemo(() => createStyles(colors), [colors]);

    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: colors.primary,
                tabBarInactiveTintColor: colors.textTertiary,
                tabBarStyle: styles.tabBar,
                tabBarLabelStyle: styles.tabLabel,
                tabBarItemStyle: styles.tabItem,
            }}
        >
            <Tabs.Screen
                name="scan"
                options={{
                    title: 'Scan',
                    tabBarIcon: ({ color, focused }) => (
                        <View style={[styles.iconContainer, focused && styles.iconContainerActive]}>
                            <Ionicons
                                name={focused ? 'scan' : 'scan-outline'}
                                size={24}
                                color={focused ? 'white' : color}
                            />
                        </View>
                    ),
                    tabBarLabel: () => null, // Hide label for scan (it has the special icon)
                }}
            />
            <Tabs.Screen
                name="pantry"
                options={{
                    title: 'Pantry',
                    tabBarIcon: ({ color, focused }) => (
                        <Ionicons
                            name={focused ? 'basket' : 'basket-outline'}
                            size={24}
                            color={color}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="recipes"
                options={{
                    title: 'Recipes',
                    tabBarIcon: ({ color, focused }) => (
                        <Ionicons
                            name={focused ? 'restaurant' : 'restaurant-outline'}
                            size={24}
                            color={color}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="shopping"
                options={{
                    title: 'Shop',
                    tabBarIcon: ({ color, focused }) => (
                        <Ionicons
                            name={focused ? 'cart' : 'cart-outline'}
                            size={24}
                            color={color}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="profile"
                options={{
                    title: 'Profile',
                    tabBarIcon: ({ color, focused }) => (
                        <Ionicons
                            name={focused ? 'person' : 'person-outline'}
                            size={24}
                            color={color}
                        />
                    ),
                }}
            />
        </Tabs>
    );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    tabBar: {
        backgroundColor: colors.surface,
        borderTopWidth: 0,
        height: 80,
        paddingTop: spacing.sm,
        paddingBottom: spacing.lg,
        ...shadows.md,
    },
    tabLabel: {
        fontSize: 12,
        fontWeight: '500',
    },
    tabItem: {
        paddingTop: spacing.xs,
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
    },
    iconContainerActive: {
        backgroundColor: colors.primary,
        ...shadows.md,
    },
});
