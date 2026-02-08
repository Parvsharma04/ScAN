import { View, Text, ActivityIndicator, StyleSheet, Platform } from 'react-native';
import { Redirect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/stores/auth-store';
import { useThemeStore } from '@/stores/theme-store';
import { typography } from '@/theme/typography';
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo } from 'react';
import { ThemeColors } from '@/theme/types';

export default function Index() {
    const { isAuthenticated, isLoading, isInitialized } = useAuthStore();
    const { colors } = useThemeStore();

    // Create styles with dynamic colors
    const styles = useMemo(() => createStyles(colors), [colors]);

    console.log('[Index] Auth State:', { isAuthenticated, isLoading, isInitialized });

    // Show splash screen while checking auth
    if (isLoading || !isInitialized) {
        console.log('[Index] Showing splash screen');
        return (
            <View style={styles.container}>
                <LinearGradient
                    colors={colors.primaryGradient}
                    style={styles.gradient}
                >
                    <View style={styles.content}>
                        <Ionicons name="qr-code-outline" size={80} color="white" />
                        <Text style={styles.title}>ScAN</Text>
                        <ActivityIndicator color="white" size="small" style={styles.loader} />
                    </View>
                </LinearGradient>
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

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: {
        flex: 1,
    },
    gradient: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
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
