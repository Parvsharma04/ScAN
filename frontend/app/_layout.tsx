import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAuthStore } from '@/stores/auth-store';
import * as Colors from '@/theme/colors';

export default function RootLayout() {
    const checkAuthStatus = useAuthStore((state) => state.checkAuthStatus);

    // Check auth status on app load
    useEffect(() => {
        checkAuthStatus();
    }, [checkAuthStatus]);

    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <SafeAreaProvider>
                <StatusBar style="dark" backgroundColor={Colors.background} />
                <Stack
                    screenOptions={{
                        headerShown: false,
                        contentStyle: { backgroundColor: Colors.background },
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
