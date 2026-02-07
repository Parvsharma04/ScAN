import { View, Text, ActivityIndicator, StyleSheet, Platform } from 'react-native';
import { Redirect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/stores/auth-store';
import * as Colors from '@/theme/colors';
import { typography } from '@/theme/typography';

export default function Index() {
    const { isAuthenticated, isLoading, isInitialized } = useAuthStore();
    console.log('[Index] Auth State:', { isAuthenticated, isLoading, isInitialized });

    // Show splash screen while checking auth
    if (isLoading || !isInitialized) {
        console.log('[Index] Showing splash screen');
        return (
            <View style={styles.container}>
                <View style={styles.content}>
                    <Ionicons name="qr-code-outline" size={80} color="white" />
                    <Text style={styles.title}>ScAN</Text>
                    <ActivityIndicator color="white" size="small" style={styles.loader} />
                </View>
            </View>
        );
    }

    // Redirect based on auth state
    if (isAuthenticated) {
        console.log('[Index] Redirecting to tabs');
        return <Redirect href="/(tabs)/scan" />;
    }

    console.log('[Index] Redirecting to login');
    return <Redirect href="/login" />;
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: Colors.primary,
    },
    content: {
        alignItems: 'center',
    },
    title: {
        ...typography.h1,
        color: 'white',
        fontSize: 36,
        letterSpacing: 2,
        marginTop: 24,
    },
    loader: {
        marginTop: 32,
    },
});
