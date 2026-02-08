import { useEffect, useCallback, useState } from 'react';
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
    const { items, isLoading, syncWithBackend, removeItem, markAsUsed, updateItem, getInsights } = usePantryStore();
    const insights = getInsights();

    const [editModalVisible, setEditModalVisible] = useState(false);
    const [editingItem, setEditingItem] = useState<GroceryItem | null>(null);
    const [editQuantity, setEditQuantity] = useState('');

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
                <View style={[styles.insightIconBg, { backgroundColor: `${Colors.primary}20` }]}>
                    <Ionicons name="cube-outline" size={18} color={Colors.primary} />
                </View>
                <Text style={styles.insightValue}>{insights.totalItems}</Text>
                <Text style={styles.insightLabel}>Total</Text>
            </View>
            <View style={styles.insightItem}>
                <View style={[styles.insightIconBg, { backgroundColor: `${Colors.warning}20` }]}>
                    <Ionicons name="time-outline" size={18} color={Colors.warning} />
                </View>
                <Text style={styles.insightValue}>{insights.runningLowCount}</Text>
                <Text style={styles.insightLabel}>Aging</Text>
            </View>
            <View style={styles.insightItem}>
                <View style={[styles.insightIconBg, { backgroundColor: `${Colors.success}20` }]}>
                    <Ionicons name="leaf-outline" size={18} color={Colors.success} />
                </View>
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
                onPress={() => handleEditItem(item)}
                onLongPress={() => handleRemoveItem(item)}
                activeOpacity={0.7}
            >
                <View style={[styles.cardAccent, isOld && { backgroundColor: Colors.warning }]} />
                {item.imageUrl ? (
                    <Image source={{ uri: item.imageUrl }} style={styles.itemImage} resizeMode="cover" />
                ) : (
                    <View style={[styles.itemIcon, { backgroundColor: `${Colors.primary}15` }]}>
                        <Ionicons name={getCategoryIcon(item.category)} size={24} color={Colors.primary} />
                    </View>
                )}
                <View style={styles.itemContent}>
                    <Text style={styles.itemName} numberOfLines={1}>
                        {item.name}
                    </Text>
                    <View style={styles.itemMeta}>
                        <Text style={styles.itemQuantity}>
                            {item.quantity} {item.unit}
                        </Text>
                        {item.category && (
                            <View style={styles.categoryBadge}>
                                <Text style={styles.categoryText}>{item.category}</Text>
                            </View>
                        )}
                    </View>
                    {isOld && (
                        <View style={styles.warningBadge}>
                            <Ionicons name="alert-circle" size={12} color={Colors.warning} />
                            <Text style={styles.warningText}>{daysOld} days old</Text>
                        </View>
                    )}
                </View>
                <TouchableOpacity style={styles.useButton} onPress={() => handleUseItem(item)}>
                    <Ionicons name="checkmark-circle" size={32} color={Colors.success} />
                </TouchableOpacity>
            </TouchableOpacity>
        );
    };

    const renderEmpty = () => (
        <View style={styles.emptyContainer}>
            <View style={styles.emptyIconContainer}>
                <Ionicons name="basket-outline" size={64} color={Colors.textTertiary} />
            </View>
            <Text style={styles.emptyTitle}>Your Pantry is Empty</Text>
            <Text style={styles.emptyText}>
                Scan products to add them to your pantry
            </Text>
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
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Edit Item</Text>
                        <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                            <Ionicons name="close" size={24} color={Colors.text} />
                        </TouchableOpacity>
                    </View>

                    {editingItem && (
                        <>
                            <Text style={styles.editItemName}>{editingItem.name}</Text>

                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>Quantity</Text>
                                <View style={styles.quantityRow}>
                                    <TouchableOpacity
                                        style={styles.quantityButton}
                                        onPress={() => setEditQuantity(Math.max(1, parseFloat(editQuantity) - 1).toString())}
                                    >
                                        <Ionicons name="remove" size={20} color={Colors.text} />
                                    </TouchableOpacity>
                                    <TextInput
                                        style={styles.quantityInput}
                                        value={editQuantity}
                                        onChangeText={setEditQuantity}
                                        keyboardType="numeric"
                                        textAlign="center"
                                    />
                                    <TouchableOpacity
                                        style={styles.quantityButton}
                                        onPress={() => setEditQuantity((parseFloat(editQuantity) + 1).toString())}
                                    >
                                        <Ionicons name="add" size={20} color={Colors.text} />
                                    </TouchableOpacity>
                                    <Text style={styles.unitLabel}>{editingItem.unit}</Text>
                                </View>
                            </View>

                            <View style={styles.modalActions}>
                                <TouchableOpacity
                                    style={styles.cancelModalButton}
                                    onPress={() => setEditModalVisible(false)}
                                >
                                    <Text style={styles.cancelModalText}>Cancel</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={styles.saveButton}
                                    onPress={handleSaveEdit}
                                >
                                    <Text style={styles.saveButtonText}>Save Changes</Text>
                                </TouchableOpacity>
                            </View>
                        </>
                    )}
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>My Pantry</Text>
                <Text style={styles.headerSubtitle}>Tap to edit • Long press to remove</Text>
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

            {renderEditModal()}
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
    headerSubtitle: {
        ...typography.bodySmall,
        color: Colors.textSecondary,
        marginTop: 2,
    },
    insightsContainer: {
        flexDirection: 'row',
        marginHorizontal: spacing.lg,
        marginBottom: spacing.md,
        gap: spacing.sm,
    },
    insightItem: {
        flex: 1,
        backgroundColor: Colors.surface,
        borderRadius: radius.lg,
        padding: spacing.md,
        alignItems: 'center',
        ...shadows.sm,
    },
    insightIconBg: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.xs,
    },
    insightValue: {
        ...typography.h3,
    },
    insightLabel: {
        ...typography.labelSmall,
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
        marginBottom: spacing.sm,
        overflow: 'hidden',
        ...shadows.sm,
    },
    cardAccent: {
        width: 4,
        alignSelf: 'stretch',
        backgroundColor: Colors.primary,
    },
    itemImage: {
        width: 56,
        height: 56,
        marginLeft: spacing.md,
        borderRadius: radius.md,
        backgroundColor: Colors.background,
    },
    itemIcon: {
        width: 56,
        height: 56,
        marginLeft: spacing.md,
        borderRadius: radius.md,
        justifyContent: 'center',
        alignItems: 'center',
    },
    itemContent: {
        flex: 1,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.md,
    },
    itemName: {
        ...typography.labelLarge,
        marginBottom: 4,
    },
    itemMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    itemQuantity: {
        ...typography.bodySmall,
        color: Colors.textSecondary,
    },
    categoryBadge: {
        backgroundColor: `${Colors.primary}15`,
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
        borderRadius: radius.sm,
    },
    categoryText: {
        ...typography.labelSmall,
        color: Colors.primary,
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
        padding: spacing.md,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 80,
    },
    emptyIconContainer: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: `${Colors.textTertiary}15`,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    emptyTitle: {
        ...typography.h3,
        marginBottom: spacing.sm,
    },
    emptyText: {
        ...typography.bodyMedium,
        color: Colors.textSecondary,
        textAlign: 'center',
    },
    // Modal styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: Colors.surface,
        borderTopLeftRadius: radius.xl,
        borderTopRightRadius: radius.xl,
        padding: spacing.lg,
        paddingBottom: spacing.xxl,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    modalTitle: {
        ...typography.h3,
    },
    editItemName: {
        ...typography.labelLarge,
        marginBottom: spacing.lg,
        color: Colors.textSecondary,
    },
    inputGroup: {
        marginBottom: spacing.lg,
    },
    inputLabel: {
        ...typography.labelMedium,
        marginBottom: spacing.sm,
        color: Colors.textSecondary,
    },
    quantityRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    quantityButton: {
        width: 44,
        height: 44,
        borderRadius: radius.md,
        backgroundColor: Colors.background,
        justifyContent: 'center',
        alignItems: 'center',
    },
    quantityInput: {
        flex: 1,
        height: 44,
        backgroundColor: Colors.background,
        borderRadius: radius.md,
        ...typography.labelLarge,
        paddingHorizontal: spacing.md,
    },
    unitLabel: {
        ...typography.labelMedium,
        color: Colors.textSecondary,
        minWidth: 40,
    },
    modalActions: {
        flexDirection: 'row',
        gap: spacing.md,
        marginTop: spacing.md,
    },
    cancelModalButton: {
        flex: 1,
        height: 48,
        borderRadius: radius.lg,
        backgroundColor: Colors.background,
        justifyContent: 'center',
        alignItems: 'center',
    },
    cancelModalText: {
        ...typography.labelLarge,
        color: Colors.textSecondary,
    },
    saveButton: {
        flex: 2,
        height: 48,
        borderRadius: radius.lg,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    saveButtonText: {
        ...typography.labelLarge,
        color: 'white',
    },
});
