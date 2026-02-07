import { useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    RefreshControl,
    Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Colors from '@/theme/colors';
import { typography } from '@/theme/typography';
import { spacing, radius, shadows } from '@/theme/spacing';
import { usePantryStore, PantryInsights } from '@/stores/pantry-store';
import { GroceryItem, getDaysSinceAdded } from '@/types/grocery-item';

export default function PantryScreen() {
    const { items, isLoading, syncWithBackend, removeItem, markAsUsed, getInsights } = usePantryStore();
    const insights = getInsights();

    useEffect(() => {
        syncWithBackend();
    }, []);

    const handleRefresh = useCallback(() => {
        syncWithBackend();
    }, [syncWithBackend]);

    const handleRemoveItem = (item: GroceryItem) => {
        Alert.alert(
            'Remove Item',
            `Remove ${item.name} from pantry?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Remove',
                    style: 'destructive',
                    onPress: async () => {
                        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                        removeItem(item.id);
                    },
                },
            ]
        );
    };

    const handleUseItem = async (item: GroceryItem) => {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        markAsUsed(item.id);
    };

    const getCategoryIcon = (category?: string): keyof typeof Ionicons.glyphMap => {
        switch (category) {
            case 'Vegetables': return 'leaf-outline';
            case 'Fruits': return 'nutrition-outline';
            case 'Dairy': return 'water-outline';
            case 'Grains': return 'grid-outline';
            case 'Spices': return 'flame-outline';
            case 'Snacks': return 'fast-food-outline';
            case 'Beverages': return 'cafe-outline';
            default: return 'cube-outline';
        }
    };

    const renderInsights = () => (
        <View style={styles.insightsContainer}>
            <View style={styles.insightItem}>
                <Ionicons name="cube-outline" size={20} color={Colors.primary} />
                <Text style={styles.insightValue}>{insights.totalItems}</Text>
                <Text style={styles.insightLabel}>Total Items</Text>
            </View>
            <View style={styles.insightDivider} />
            <View style={styles.insightItem}>
                <Ionicons name="time-outline" size={20} color={Colors.warning} />
                <Text style={styles.insightValue}>{insights.runningLowCount}</Text>
                <Text style={styles.insightLabel}>Aging</Text>
            </View>
            <View style={styles.insightDivider} />
            <View style={styles.insightItem}>
                <Ionicons name="leaf-outline" size={20} color={Colors.success} />
                <Text style={styles.insightValue}>{insights.freshItemsCount}</Text>
                <Text style={styles.insightLabel}>Fresh</Text>
            </View>
        </View>
    );

    const renderItem = ({ item }: { item: GroceryItem }) => {
        const daysOld = getDaysSinceAdded(item);
        const isOld = daysOld > 5;

        return (
            <TouchableOpacity
                style={styles.itemCard}
                onLongPress={() => handleRemoveItem(item)}
                activeOpacity={0.7}
            >
                <View style={[styles.itemIcon, { backgroundColor: `${Colors.primary}20` }]}>
                    <Ionicons name={getCategoryIcon(item.category)} size={24} color={Colors.primary} />
                </View>
                <View style={styles.itemContent}>
                    <Text style={styles.itemName} numberOfLines={1}>
                        {item.name}
                    </Text>
                    <Text style={styles.itemDetails}>
                        {item.quantity} {item.unit} • {item.category ?? 'Other'}
                    </Text>
                    {isOld && (
                        <View style={styles.warningBadge}>
                            <Ionicons name="alert-circle" size={12} color={Colors.warning} />
                            <Text style={styles.warningText}>{daysOld} days old</Text>
                        </View>
                    )}
                </View>
                <TouchableOpacity style={styles.useButton} onPress={() => handleUseItem(item)}>
                    <Ionicons name="checkmark-circle-outline" size={28} color={Colors.success} />
                </TouchableOpacity>
            </TouchableOpacity>
        );
    };

    const renderEmpty = () => (
        <View style={styles.emptyContainer}>
            <Ionicons name="basket-outline" size={80} color={Colors.textTertiary} />
            <Text style={styles.emptyTitle}>Your Pantry is Empty</Text>
            <Text style={styles.emptyText}>
                Start scanning products to add them to your pantry.
            </Text>
        </View>
    );

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>My Pantry</Text>
            </View>

            {renderInsights()}

            <FlatList
                data={items}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={renderEmpty}
                refreshControl={
                    <RefreshControl
                        refreshing={isLoading}
                        onRefresh={handleRefresh}
                        tintColor={Colors.primary}
                        colors={[Colors.primary]}
                    />
                }
            />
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
    insightsContainer: {
        flexDirection: 'row',
        backgroundColor: Colors.surface,
        marginHorizontal: spacing.lg,
        borderRadius: radius.lg,
        padding: spacing.lg,
        marginBottom: spacing.md,
        ...shadows.sm,
    },
    insightItem: {
        flex: 1,
        alignItems: 'center',
    },
    insightDivider: {
        width: 1,
        backgroundColor: Colors.border,
        marginHorizontal: spacing.sm,
    },
    insightValue: {
        ...typography.h3,
        marginTop: spacing.xs,
    },
    insightLabel: {
        ...typography.bodySmall,
        color: Colors.textSecondary,
    },
    listContent: {
        padding: spacing.lg,
        paddingTop: spacing.sm,
        flexGrow: 1,
    },
    itemCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.surface,
        borderRadius: radius.lg,
        padding: spacing.md,
        marginBottom: spacing.sm,
        ...shadows.sm,
    },
    itemIcon: {
        width: 48,
        height: 48,
        borderRadius: radius.md,
        justifyContent: 'center',
        alignItems: 'center',
    },
    itemContent: {
        flex: 1,
        marginLeft: spacing.md,
    },
    itemName: {
        ...typography.labelLarge,
        marginBottom: 2,
    },
    itemDetails: {
        ...typography.bodySmall,
        color: Colors.textSecondary,
    },
    warningBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing.xs,
        gap: 4,
    },
    warningText: {
        ...typography.labelSmall,
        color: Colors.warning,
    },
    useButton: {
        padding: spacing.sm,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 100,
    },
    emptyTitle: {
        ...typography.h3,
        marginTop: spacing.lg,
        marginBottom: spacing.sm,
    },
    emptyText: {
        ...typography.bodyMedium,
        color: Colors.textSecondary,
        textAlign: 'center',
    },
});
