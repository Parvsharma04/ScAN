import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useColorScheme } from 'react-native';
import { useAuthStore } from '@/stores/auth-store';
import { useThemeStore } from '@/stores/theme-store';

export default function RootLayout() {
    const checkAuthStatus = useAuthStore((state) => state.checkAuthStatus);
    const { colors, mode } = useThemeStore();

    // Check auth status on app load
    useEffect(() => {
        checkAuthStatus();
    }, [checkAuthStatus]);

    // System theme listener
    const systemColorScheme = useColorScheme();
    useEffect(() => {
        if (mode === 'system') {
            useThemeStore.getState().setSystemColors(systemColorScheme);
        }
    }, [mode, systemColorScheme]);

    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <SafeAreaProvider>
                <StatusBar
                    style={mode === 'dark' ? 'light' : 'dark'}
                    backgroundColor={colors.background}
                />
                <Stack
                    screenOptions={{
                        headerShown: false,
                        contentStyle: { backgroundColor: colors.background },
                        animation: 'slide_from_right',
                    }}
                >
                    <Stack.Screen name="index" />
                    <Stack.Screen name="login" />
                    <Stack.Screen name="register" />
                    <Stack.Screen name="onboarding" />
                    <Stack.Screen name="(tabs)" />
                </Stack>
            </SafeAreaProvider>
        </GestureHandlerRootView>
    );
}
