import { useEffect, useCallback, useState, useRef, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    RefreshControl,
    Alert,
    Image,
    Modal,
    TextInput,
    KeyboardAvoidingView,
    Platform,
    Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useThemeStore } from '@/stores/theme-store';
import { typography } from '@/theme/typography';
import { spacing, radius, shadows } from '@/theme/spacing';
import { usePantryStore } from '@/stores/pantry-store';
import { GroceryItem, getDaysSinceAdded } from '@/types/grocery-item';
import { ThemeColors } from '@/theme/types';

export default function PantryScreen() {
    const router = useRouter();
    const { items, isLoading, syncWithBackend, removeItem, markAsUsed, updateItem, getInsights } = usePantryStore();
    const insights = getInsights();
    const { colors } = useThemeStore();
    const styles = useMemo(() => createStyles(colors), [colors]);

    const [editModalVisible, setEditModalVisible] = useState(false);
    const [editingItem, setEditingItem] = useState<GroceryItem | null>(null);
    const [editQuantity, setEditQuantity] = useState('');
    const fadeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        syncWithBackend();
        Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
        }).start();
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
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        markAsUsed(item.id);
    };

    const handleEditItem = (item: GroceryItem) => {
        setEditingItem(item);
        setEditQuantity(item.quantity.toString());
        setEditModalVisible(true);
    };

    const handleSaveEdit = async () => {
        if (!editingItem) return;
        const newQuantity = parseFloat(editQuantity);
        if (isNaN(newQuantity) || newQuantity <= 0) return;

        const quantityChange = newQuantity - editingItem.quantity;
        if (quantityChange !== 0) {
            await updateItem(editingItem.id, quantityChange, 'adjust');
        }
        setEditModalVisible(false);
        setEditingItem(null);
    };

    const getFreshnessColor = (daysOld: number): string => {
        if (daysOld <= 2) return colors.success;
        if (daysOld <= 5) return colors.warning;
        return colors.error;
    };

    const getFreshnessLabel = (daysOld: number): string => {
        if (daysOld === 0) return 'Added today';
        if (daysOld === 1) return 'Added yesterday';
        if (daysOld <= 5) return `${daysOld} days ago`;
        return `${daysOld} days old`;
    };

    const renderInsights = () => (
        <Animated.View style={[styles.insightsContainer, { opacity: fadeAnim }]}>
            <LinearGradient
                colors={['rgba(99, 102, 241, 0.15)', 'rgba(139, 92, 246, 0.1)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.insightsGradient}
            >
                <View style={styles.insightsRow}>
                    <View style={styles.insightCard}>
                        <LinearGradient
                            colors={[colors.primary, '#8B5CF6']}
                            style={styles.insightIconGradient}
                        >
                            <Ionicons name="cube" size={20} color="white" />
                        </LinearGradient>
                        <Text style={styles.insightValue}>{insights.totalItems}</Text>
                        <Text style={styles.insightLabel}>Total Items</Text>
                    </View>

                    <View style={styles.insightCard}>
                        <LinearGradient
                            colors={[colors.success, '#10B981']}
                            style={styles.insightIconGradient}
                        >
                            <Ionicons name="sparkles" size={20} color="white" />
                        </LinearGradient>
                        <Text style={styles.insightValue}>{insights.freshItemsCount}</Text>
                        <Text style={styles.insightLabel}>Fresh</Text>
                    </View>

                    <View style={styles.insightCard}>
                        <LinearGradient
                            colors={[colors.warning, '#F59E0B']}
                            style={styles.insightIconGradient}
                        >
                            <Ionicons name="time" size={20} color="white" />
                        </LinearGradient>
                        <Text style={styles.insightValue}>{insights.runningLowCount}</Text>
                        <Text style={styles.insightLabel}>Aging</Text>
                    </View>
                </View>
            </LinearGradient>
        </Animated.View>
    );

    const renderItem = ({ item, index }: { item: GroceryItem; index: number }) => {
        const daysOld = getDaysSinceAdded(item);
        const freshnessColor = getFreshnessColor(daysOld);

        return (
            <Animated.View
                style={[
                    styles.itemCardContainer,
                    {
                        opacity: fadeAnim,
                        transform: [{
                            translateY: fadeAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [20, 0],
                            }),
                        }],
                    },
                ]}
            >
                <TouchableOpacity
                    style={styles.itemCard}
                    onPress={() => handleEditItem(item)}
                    onLongPress={() => handleRemoveItem(item)}
                    activeOpacity={0.8}
                >
                    {/* Freshness indicator bar */}
                    <View style={[styles.freshnessBar, { backgroundColor: freshnessColor }]} />

                    {/* Product image or icon */}
                    <View style={styles.imageContainer}>
                        {item.imageUrl ? (
                            <Image
                                source={{ uri: item.imageUrl }}
                                style={styles.productImage}
                                resizeMode="cover"
                            />
                        ) : (
                            <LinearGradient
                                colors={[`${colors.primary}30`, `${colors.primary}15`]}
                                style={styles.placeholderImage}
                            >
                                <Ionicons name="cube-outline" size={28} color={colors.primary} />
                            </LinearGradient>
                        )}
                    </View>

                    {/* Item details */}
                    <View style={styles.itemDetails}>
                        <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>

                        <View style={styles.metaRow}>
                            <View style={styles.quantityBadge}>
                                <Text style={styles.quantityText}>
                                    {item.quantity} {item.unit}
                                </Text>
                            </View>
                            {item.category && (
                                <View style={styles.categoryBadge}>
                                    <Text style={styles.categoryText}>{item.category}</Text>
                                </View>
                            )}
                        </View>

                        <View style={styles.freshnessRow}>
                            <View style={[styles.freshnessDot, { backgroundColor: freshnessColor }]} />
                            <Text style={[styles.freshnessText, { color: freshnessColor }]}>
                                {getFreshnessLabel(daysOld)}
                            </Text>
                        </View>
                    </View>

                    {/* Actions */}
                    <View style={styles.actionsContainer}>
                        <TouchableOpacity
                            style={styles.useButton}
                            onPress={() => handleUseItem(item)}
                        >
                            <LinearGradient
                                colors={[colors.success, '#10B981']}
                                style={styles.useButtonGradient}
                            >
                                <Ionicons name="checkmark" size={20} color="white" />
                            </LinearGradient>
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            </Animated.View>
        );
    };

    const renderEmpty = () => (
        <View style={styles.emptyContainer}>
            <LinearGradient
                colors={['rgba(99, 102, 241, 0.1)', 'rgba(139, 92, 246, 0.05)']}
                style={styles.emptyIconBg}
            >
                <Ionicons name="basket-outline" size={64} color={colors.primary} />
            </LinearGradient>
            <Text style={styles.emptyTitle}>Your Pantry is Empty</Text>
            <Text style={styles.emptySubtitle}>
                Scan products or add items manually to get started
            </Text>
            <TouchableOpacity style={styles.emptyButton} onPress={() => router.push('/scan')}>
                <LinearGradient
                    colors={[colors.primary, '#8B5CF6']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.emptyButtonGradient}
                >
                    <Ionicons name="scan" size={20} color="white" />
                    <Text style={styles.emptyButtonText}>Start Scanning</Text>
                </LinearGradient>
            </TouchableOpacity>
        </View>
    );

    const renderEditModal = () => (
        <Modal
            visible={editModalVisible}
            transparent
            animationType="slide"
            onRequestClose={() => setEditModalVisible(false)}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.modalOverlay}
            >
                <View style={styles.modalContent}>
                    <View style={styles.modalHandle} />

                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Edit Item</Text>
                        <TouchableOpacity
                            style={styles.modalCloseButton}
                            onPress={() => setEditModalVisible(false)}
                        >
                            <Ionicons name="close" size={24} color={colors.textSecondary} />
                        </TouchableOpacity>
                    </View>

                    {editingItem && (
                        <>
                            <View style={styles.editItemHeader}>
                                {editingItem.imageUrl ? (
                                    <Image
                                        source={{ uri: editingItem.imageUrl }}
                                        style={styles.editItemImage}
                                        resizeMode="cover"
                                    />
                                ) : (
                                    <View style={styles.editItemPlaceholder}>
                                        <Ionicons name="cube-outline" size={24} color={colors.primary} />
                                    </View>
                                )}
                                <Text style={styles.editItemName}>{editingItem.name}</Text>
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>Quantity</Text>
                                <View style={styles.quantityRow}>
                                    <TouchableOpacity
                                        style={styles.quantityButton}
                                        onPress={() => {
                                            const val = Math.max(1, parseFloat(editQuantity) - 1);
                                            setEditQuantity(val.toString());
                                        }}
                                    >
                                        <Ionicons name="remove" size={24} color={colors.textPrimary} />
                                    </TouchableOpacity>
                                    <TextInput
                                        style={styles.quantityInput}
                                        value={editQuantity}
                                        onChangeText={setEditQuantity}
                                        keyboardType="numeric"
                                        textAlign="center"
                                        placeholderTextColor={colors.textTertiary}
                                    />
                                    <TouchableOpacity
                                        style={styles.quantityButton}
                                        onPress={() => {
                                            const val = parseFloat(editQuantity) + 1;
                                            setEditQuantity(val.toString());
                                        }}
                                    >
                                        <Ionicons name="add" size={24} color={colors.textPrimary} />
                                    </TouchableOpacity>
                                    <Text style={styles.unitLabel}>{editingItem.unit}</Text>
                                </View>
                            </View>

                            <View style={styles.modalActions}>
                                <TouchableOpacity
                                    style={styles.deleteButton}
                                    onPress={() => {
                                        setEditModalVisible(false);
                                        handleRemoveItem(editingItem);
                                    }}
                                >
                                    <Ionicons name="trash-outline" size={20} color={colors.error} />
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={styles.cancelModalButton}
                                    onPress={() => setEditModalVisible(false)}
                                >
                                    <Text style={styles.cancelModalText}>Cancel</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={styles.saveButtonContainer}
                                    onPress={handleSaveEdit}
                                >
                                    <LinearGradient
                                        colors={[colors.primary, '#8B5CF6']}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 0 }}
                                        style={styles.saveButton}
                                    >
                                        <Text style={styles.saveButtonText}>Save</Text>
                                    </LinearGradient>
                                </TouchableOpacity>
                            </View>
                        </>
                    )}
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );

    return (
        <View style={styles.container}>
            <LinearGradient
                colors={[colors.background, colors.background]} // Using background instead of hardcoded
                style={StyleSheet.absoluteFill}
            />

            <SafeAreaView style={styles.safeArea} edges={['top']}>
                {/* Header */}
                <View style={styles.header}>
                    <View>
                        <Text style={styles.headerTitle}>My Pantry</Text>
                        <Text style={styles.headerSubtitle}>
                            {items.length > 0
                                ? `${items.length} item${items.length !== 1 ? 's' : ''} stored`
                                : 'No items yet'
                            }
                        </Text>
                    </View>
                </View>

                {items.length > 0 && renderInsights()}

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
                            tintColor={colors.primary}
                            colors={[colors.primary]}
                        />
                    }
                />

                {renderEditModal()}
            </SafeAreaView>
        </View>
    );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    safeArea: {
        flex: 1,
    },
    header: {
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.md,
        paddingBottom: spacing.sm,
    },
    headerTitle: {
        ...typography.h1,
        fontSize: 28,
        fontWeight: '700',
        color: colors.textPrimary,
    },
    headerSubtitle: {
        ...typography.bodyMedium,
        color: colors.textSecondary,
        marginTop: 2,
    },

    // Insights
    insightsContainer: {
        marginHorizontal: spacing.lg,
        marginBottom: spacing.lg,
        borderRadius: radius.xl,
        overflow: 'hidden',
    },
    insightsGradient: {
        padding: spacing.md,
        borderRadius: radius.xl,
        borderWidth: 1,
        borderColor: `${colors.primary}30`,
    },
    insightsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    insightCard: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: spacing.sm,
    },
    insightIconGradient: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.xs,
    },
    insightValue: {
        ...typography.h2,
        fontSize: 24,
        fontWeight: '700',
        color: colors.textPrimary,
    },
    insightLabel: {
        ...typography.labelSmall,
        color: colors.textSecondary,
        marginTop: 2,
    },

    // List
    listContent: {
        padding: spacing.lg,
        paddingTop: spacing.sm,
        flexGrow: 1,
    },

    // Item Card
    itemCardContainer: {
        marginBottom: spacing.md,
    },
    itemCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderRadius: radius.xl,
        overflow: 'hidden',
        ...shadows.md,
    },
    freshnessBar: {
        width: 4,
        alignSelf: 'stretch',
    },
    imageContainer: {
        marginLeft: spacing.md,
        marginVertical: spacing.md,
    },
    productImage: {
        width: 64,
        height: 64,
        borderRadius: radius.lg,
        backgroundColor: colors.cardBackground,
    },
    placeholderImage: {
        width: 64,
        height: 64,
        borderRadius: radius.lg,
        justifyContent: 'center',
        alignItems: 'center',
    },
    itemDetails: {
        flex: 1,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.md,
    },
    itemName: {
        ...typography.labelLarge,
        fontSize: 16,
        fontWeight: '600',
        marginBottom: spacing.xs,
        color: colors.textPrimary,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        marginBottom: spacing.xs,
    },
    quantityBadge: {
        backgroundColor: colors.background,
        paddingHorizontal: spacing.sm,
        paddingVertical: 4,
        borderRadius: radius.sm,
    },
    quantityText: {
        ...typography.labelSmall,
        fontWeight: '600',
        color: colors.textPrimary,
    },
    categoryBadge: {
        backgroundColor: `${colors.primary}15`,
        paddingHorizontal: spacing.sm,
        paddingVertical: 4,
        borderRadius: radius.sm,
    },
    categoryText: {
        ...typography.labelSmall,
        color: colors.primary,
        fontWeight: '500',
    },
    freshnessRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    freshnessDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
    },
    freshnessText: {
        ...typography.labelSmall,
        fontWeight: '500',
    },
    actionsContainer: {
        paddingRight: spacing.md,
    },
    useButton: {
        overflow: 'hidden',
        borderRadius: 20,
    },
    useButtonGradient: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },

    // Empty State
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: spacing.xl,
        paddingTop: 40,
    },
    emptyIconBg: {
        width: 120,
        height: 120,
        borderRadius: 60,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    emptyTitle: {
        ...typography.h2,
        marginBottom: spacing.sm,
        textAlign: 'center',
        color: colors.textPrimary,
    },
    emptySubtitle: {
        ...typography.bodyMedium,
        color: colors.textSecondary,
        textAlign: 'center',
        marginBottom: spacing.xl,
    },
    emptyButton: {
        borderRadius: radius.lg,
        overflow: 'hidden',
    },
    emptyButtonGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.md,
    },
    emptyButtonText: {
        ...typography.labelLarge,
        color: 'white',
        fontWeight: '600',
    },

    // Modal
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: colors.surface,
        borderTopLeftRadius: radius.xl,
        borderTopRightRadius: radius.xl,
        paddingHorizontal: spacing.lg,
        paddingBottom: 40,
    },
    modalHandle: {
        width: 40,
        height: 4,
        backgroundColor: colors.border,
        borderRadius: 2,
        alignSelf: 'center',
        marginTop: spacing.md,
        marginBottom: spacing.lg,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    modalTitle: {
        ...typography.h2,
        color: colors.textPrimary,
    },
    modalCloseButton: {
        padding: spacing.xs,
    },
    editItemHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        marginBottom: spacing.xl,
        padding: spacing.md,
        backgroundColor: colors.background, // Using dynamic background
        borderRadius: radius.lg,
    },
    editItemImage: {
        width: 56,
        height: 56,
        borderRadius: radius.md,
    },
    editItemPlaceholder: {
        width: 56,
        height: 56,
        borderRadius: radius.md,
        backgroundColor: `${colors.primary}15`,
        justifyContent: 'center',
        alignItems: 'center',
    },
    editItemName: {
        ...typography.labelLarge,
        flex: 1,
        color: colors.textPrimary,
    },
    inputGroup: {
        marginBottom: spacing.xl,
    },
    inputLabel: {
        ...typography.labelMedium,
        marginBottom: spacing.sm,
        color: colors.textSecondary,
    },
    quantityRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    quantityButton: {
        width: 52,
        height: 52,
        borderRadius: radius.lg,
        backgroundColor: colors.background,
        justifyContent: 'center',
        alignItems: 'center',
    },
    quantityInput: {
        flex: 1,
        height: 52,
        backgroundColor: colors.background,
        borderRadius: radius.lg,
        ...typography.h3,
        paddingHorizontal: spacing.md,
        color: colors.textPrimary,
    },
    unitLabel: {
        ...typography.labelLarge,
        color: colors.textSecondary,
        minWidth: 44,
    },
    modalActions: {
        flexDirection: 'row',
        gap: spacing.sm,
    },
    deleteButton: {
        width: 52,
        height: 52,
        borderRadius: radius.lg,
        backgroundColor: `${colors.error}15`,
        justifyContent: 'center',
        alignItems: 'center',
    },
    cancelModalButton: {
        flex: 1,
        height: 52,
        borderRadius: radius.lg,
        backgroundColor: colors.background,
        justifyContent: 'center',
        alignItems: 'center',
    },
    cancelModalText: {
        ...typography.labelLarge,
        color: colors.textSecondary,
    },
    saveButtonContainer: {
        flex: 2,
        borderRadius: radius.lg,
        overflow: 'hidden',
    },
    saveButton: {
        height: 52,
        justifyContent: 'center',
        alignItems: 'center',
    },
    saveButtonText: {
        ...typography.labelLarge,
        color: 'white',
        fontWeight: '600',
    },
});
