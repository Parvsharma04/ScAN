import React, { useEffect, useState, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    TextInput,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useThemeStore } from '@/stores/theme-store';
import { useShoppingStore, ShoppingItem } from '@/stores/shopping-store';
import { spacing, radius, shadows } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { ThemeColors } from '@/theme/types';

export default function ShoppingScreen() {
    const { colors } = useThemeStore();
    const styles = useMemo(() => createStyles(colors), [colors]);
    const { items, isLoading, loadShoppingList, addItem, toggleItemCheck, removeItem, clearCheckedItems } = useShoppingStore();

    const [newItemName, setNewItemName] = useState('');
    const [newItemQuantity, setNewItemQuantity] = useState('');
    const [isAdding, setIsAdding] = useState(false);

    useEffect(() => {
        loadShoppingList();
    }, []);

    const handleAddItem = async () => {
        if (!newItemName.trim()) return;

        setIsAdding(true);
        await addItem(newItemName, newItemQuantity);
        setNewItemName('');
        setNewItemQuantity('');
        setIsAdding(false);
    };

    const handleClearChecked = () => {
        Alert.alert(
            "Clear Checked Items",
            "Are you sure you want to remove all checked items?",
            [
                { text: "Cancel", style: "cancel" },
                { text: "Clear", style: "destructive", onPress: clearCheckedItems }
            ]
        );
    };

    const renderItem = ({ item }: { item: ShoppingItem }) => (
        <TouchableOpacity
            style={[styles.itemCard, item.checked && styles.itemCardChecked]}
            onPress={() => toggleItemCheck(item.id)}
            activeOpacity={0.7}
        >
            <View style={[styles.checkbox, item.checked && styles.checkboxChecked]}>
                {item.checked && <Ionicons name="checkmark" size={16} color="white" />}
            </View>

            <View style={styles.itemContent}>
                <Text style={[styles.itemName, item.checked && styles.itemNameChecked]}>
                    {item.name}
                </Text>
                {item.quantity && (
                    <Text style={[styles.itemQuantity, item.checked && styles.itemQuantityChecked]}>
                        {item.quantity} {item.unit}
                    </Text>
                )}
            </View>

            <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => removeItem(item.id)}
            >
                <Ionicons name="trash-outline" size={20} color={colors.textTertiary} />
            </TouchableOpacity>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Shopping List</Text>
                {items.some(i => i.checked) && (
                    <TouchableOpacity onPress={handleClearChecked}>
                        <Text style={styles.clearButtonText}>Clear Checked</Text>
                    </TouchableOpacity>
                )}
            </View>

            <View style={styles.inputContainer}>
                <View style={styles.inputWrapper}>
                    <TextInput
                        style={styles.input}
                        placeholder="Add item..."
                        placeholderTextColor={colors.textTertiary}
                        value={newItemName}
                        onChangeText={setNewItemName}
                        onSubmitEditing={handleAddItem}
                    />
                    <TextInput
                        style={[styles.input, styles.quantityInput]}
                        placeholder="Qty"
                        placeholderTextColor={colors.textTertiary}
                        value={newItemQuantity}
                        onChangeText={setNewItemQuantity}
                        onSubmitEditing={handleAddItem}
                    />
                    <TouchableOpacity
                        style={[styles.addButton, (!newItemName.trim() || isAdding) && styles.addButtonDisabled]}
                        onPress={handleAddItem}
                        disabled={!newItemName.trim() || isAdding}
                    >
                        {isAdding ? (
                            <ActivityIndicator size="small" color="white" />
                        ) : (
                            <Ionicons name="add" size={24} color="white" />
                        )}
                    </TouchableOpacity>
                </View>
            </View>

            <FlatList
                data={items}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Ionicons name="cart-outline" size={48} color={colors.textTertiary} />
                        <Text style={styles.emptyText}>Your list is empty</Text>
                    </View>
                }
            />
        </SafeAreaView>
    );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.sm,
        paddingBottom: spacing.md,
    },
    headerTitle: {
        ...typography.h2,
        color: colors.textPrimary,
    },
    clearButtonText: {
        ...typography.bodyMedium,
        color: colors.primary,
        fontWeight: '600',
    },
    inputContainer: {
        paddingHorizontal: spacing.lg,
        paddingBottom: spacing.md,
    },
    inputWrapper: {
        flexDirection: 'row',
        gap: spacing.sm,
    },
    input: {
        flex: 1,
        height: 48,
        backgroundColor: colors.surface,
        borderRadius: radius.md,
        paddingHorizontal: spacing.md,
        color: colors.textPrimary,
        borderWidth: 1,
        borderColor: colors.border,
        ...typography.bodyMedium,
    },
    quantityInput: {
        flex: 0.4,
    },
    addButton: {
        width: 48,
        height: 48,
        backgroundColor: colors.primary,
        borderRadius: radius.md,
        justifyContent: 'center',
        alignItems: 'center',
    },
    addButtonDisabled: {
        backgroundColor: colors.textTertiary,
    },
    listContent: {
        paddingHorizontal: spacing.lg,
        paddingBottom: 100,
    },
    itemCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        padding: spacing.md,
        borderRadius: radius.md,
        marginBottom: spacing.sm,
        ...shadows.sm,
    },
    itemCardChecked: {
        opacity: 0.6,
        backgroundColor: colors.background,
    },
    checkbox: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.md,
    },
    checkboxChecked: {
        backgroundColor: colors.primary,
    },
    itemContent: {
        flex: 1,
    },
    itemName: {
        ...typography.bodyLarge,
        color: colors.textPrimary,
    },
    itemNameChecked: {
        textDecorationLine: 'line-through',
        color: colors.textTertiary,
    },
    itemQuantity: {
        ...typography.bodySmall,
        color: colors.textSecondary,
    },
    itemQuantityChecked: {
        textDecorationLine: 'line-through',
    },
    deleteButton: {
        padding: spacing.sm,
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 60,
    },
    emptyText: {
        ...typography.bodyMedium,
        color: colors.textTertiary,
        marginTop: spacing.sm,
    },
});
