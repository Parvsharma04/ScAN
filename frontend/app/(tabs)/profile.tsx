import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Alert,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Colors from '@/theme/colors';
import { typography } from '@/theme/typography';
import { spacing, radius, shadows } from '@/theme/spacing';
import { useAuthStore } from '@/stores/auth-store';
import { usePantryStore } from '@/stores/pantry-store';

export default function ProfileScreen() {
    const { user, logout } = useAuthStore();
    const { getInsights } = usePantryStore();
    const insights = getInsights();

    const handleLogout = () => {
        Alert.alert(
            'Logout',
            'Are you sure you want to logout?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Logout',
                    style: 'destructive',
                    onPress: async () => {
                        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                        await logout();
                        router.replace('/login');
                    },
                },
            ]
        );
    };

    const SettingsItem = ({
        icon,
        title,
        subtitle,
        onPress,
        showArrow = true,
        danger = false,
    }: {
        icon: keyof typeof Ionicons.glyphMap;
        title: string;
        subtitle?: string;
        onPress?: () => void;
        showArrow?: boolean;
        danger?: boolean;
    }) => (
        <TouchableOpacity
            style={styles.settingsItem}
            onPress={onPress}
            activeOpacity={onPress ? 0.7 : 1}
        >
            <View style={[styles.settingsIcon, danger && styles.settingsIconDanger]}>
                <Ionicons name={icon} size={22} color={danger ? Colors.error : Colors.primary} />
            </View>
            <View style={styles.settingsContent}>
                <Text style={[styles.settingsTitle, danger && styles.settingsTitleDanger]}>
                    {title}
                </Text>
                {subtitle && <Text style={styles.settingsSubtitle}>{subtitle}</Text>}
            </View>
            {showArrow && (
                <Ionicons name="chevron-forward" size={20} color={Colors.textTertiary} />
            )}
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScrollView showsVerticalScrollIndicator={false}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>Profile</Text>
                </View>

                {/* User Card */}
                <View style={styles.userCard}>
                    <View style={styles.avatar}>
                        <Text style={styles.avatarText}>
                            {user?.name?.charAt(0)?.toUpperCase() ?? 'U'}
                        </Text>
                    </View>
                    <View style={styles.userInfo}>
                        <Text style={styles.userName}>{user?.name ?? 'User'}</Text>
                        <Text style={styles.userEmail}>{user?.email ?? 'Not logged in'}</Text>
                    </View>
                </View>

                {/* Stats */}
                <View style={styles.statsContainer}>
                    <View style={styles.statItem}>
                        <Text style={styles.statValue}>{insights.totalItems}</Text>
                        <Text style={styles.statLabel}>Pantry Items</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statItem}>
                        <Text style={styles.statValue}>{insights.freshItemsCount}</Text>
                        <Text style={styles.statLabel}>Fresh Items</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statItem}>
                        <Text style={[styles.statValue, { color: Colors.warning }]}>
                            {insights.runningLowCount}
                        </Text>
                        <Text style={styles.statLabel}>Aging</Text>
                    </View>
                </View>

                {/* Settings */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Account</Text>
                    <View style={styles.settingsCard}>
                        <SettingsItem
                            icon="person-outline"
                            title="Edit Profile"
                            subtitle="Update your name and email"
                            onPress={() => Alert.alert('Coming Soon', 'Profile editing will be available soon.')}
                        />
                        <SettingsItem
                            icon="notifications-outline"
                            title="Notifications"
                            subtitle="Manage notification preferences"
                            onPress={() => Alert.alert('Coming Soon', 'Notification settings will be available soon.')}
                        />
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>App</Text>
                    <View style={styles.settingsCard}>
                        <SettingsItem
                            icon="color-palette-outline"
                            title="Appearance"
                            subtitle="Light mode"
                            showArrow={false}
                        />
                        <SettingsItem
                            icon="help-circle-outline"
                            title="Help & Support"
                            onPress={() => Alert.alert('Contact', 'Email us at support@scan-app.com')}
                        />
                        <SettingsItem
                            icon="information-circle-outline"
                            title="About"
                            subtitle="Version 1.0.0"
                            showArrow={false}
                        />
                    </View>
                </View>

                <View style={styles.section}>
                    <View style={styles.settingsCard}>
                        <SettingsItem
                            icon="log-out-outline"
                            title="Logout"
                            onPress={handleLogout}
                            showArrow={false}
                            danger
                        />
                    </View>
                </View>

                <View style={styles.footer}>
                    <Text style={styles.footerText}>Made with ❤️ for grocery lovers</Text>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    header: {
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
    },
    headerTitle: {
        ...typography.h2,
    },
    userCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        marginHorizontal: spacing.lg,
        borderRadius: radius.xl,
        padding: spacing.lg,
        ...shadows.sm,
    },
    avatar: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        ...typography.h2,
        color: 'white',
    },
    userInfo: {
        marginLeft: spacing.lg,
        flex: 1,
    },
    userName: {
        ...typography.h3,
    },
    userEmail: {
        ...typography.bodySmall,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    statsContainer: {
        flexDirection: 'row',
        backgroundColor: Colors.surface,
        marginHorizontal: spacing.lg,
        marginTop: spacing.md,
        borderRadius: radius.lg,
        padding: spacing.lg,
        ...shadows.sm,
    },
    statItem: {
        flex: 1,
        alignItems: 'center',
    },
    statDivider: {
        width: 1,
        backgroundColor: Colors.border,
    },
    statValue: {
        ...typography.h2,
        color: Colors.primary,
    },
    statLabel: {
        ...typography.bodySmall,
        color: Colors.textSecondary,
        marginTop: spacing.xs,
    },
    section: {
        marginTop: spacing.lg,
        paddingHorizontal: spacing.lg,
    },
    sectionTitle: {
        ...typography.labelMedium,
        color: Colors.textSecondary,
        marginBottom: spacing.sm,
        marginLeft: spacing.sm,
    },
    settingsCard: {
        backgroundColor: Colors.surface,
        borderRadius: radius.lg,
        overflow: 'hidden',
        ...shadows.sm,
    },
    settingsItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: Colors.borderLight,
    },
    settingsIcon: {
        width: 40,
        height: 40,
        borderRadius: radius.md,
        backgroundColor: `${Colors.primary}15`,
        justifyContent: 'center',
        alignItems: 'center',
    },
    settingsIconDanger: {
        backgroundColor: `${Colors.error}15`,
    },
    settingsContent: {
        flex: 1,
        marginLeft: spacing.md,
    },
    settingsTitle: {
        ...typography.labelLarge,
    },
    settingsTitleDanger: {
        color: Colors.error,
    },
    settingsSubtitle: {
        ...typography.bodySmall,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    footer: {
        alignItems: 'center',
        paddingVertical: spacing.xl,
    },
    footerText: {
        ...typography.bodySmall,
        color: Colors.textTertiary,
    },
});
