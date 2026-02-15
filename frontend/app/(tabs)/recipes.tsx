import { useEffect, useState, useCallback, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Image,
    Modal,
    ScrollView,
    ActivityIndicator,
    RefreshControl,
    Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useThemeStore } from '@/stores/theme-store';
import { typography } from '@/theme/typography';
import { spacing, radius, shadows } from '@/theme/spacing';
import { useRecipeStore } from '@/stores/recipe-store';
import { usePantryStore } from '@/stores/pantry-store';
import { ThemeColors } from '@/theme/types';
import {
    Recipe,
    MealType,
    MEAL_TYPES,
    getTotalTime,
    calculateAvailability,
    getMissingIngredients,
    getAvailableIngredients,
    getIngredientDisplayText,
} from '@/types/recipe';
import { useShoppingStore } from '@/stores/shopping-store';

type TabType = MealType | 'all';
const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - spacing.lg * 2 - spacing.md) / 2;

const TABS: { id: TabType | 'favorites'; label: string; icon: string }[] = [
    { id: 'all', label: 'All', icon: 'grid-outline' },
    { id: 'favorites', label: 'Favorites', icon: 'heart-outline' },
    ...MEAL_TYPES.map(type => ({ ...type, id: type.id as TabType })),
];

export default function RecipesScreen() {
    const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
    const [activeTab, setActiveTab] = useState<TabType | 'favorites'>('all');
    const [addingToShop, setAddingToShop] = useState(false);

    const {
        recipes,
        favorites,
        isLoading,
        generateRecipes,
        getRecipesByMealType,
        loadFavorites,
        toggleFavorite,
        isFavorite,
    } = useRecipeStore();
    const { items: pantryItems } = usePantryStore();
    const { addItems } = useShoppingStore();
    const { colors } = useThemeStore();
    const styles = useMemo(() => createStyles(colors), [colors]);

    const pantryNames = pantryItems.map((i) => i.name);

    // Filter recipes based on active tab
    const filteredRecipes = useMemo(() => {
        if (activeTab === 'favorites') {
            return favorites;
        }
        return getRecipesByMealType(activeTab as MealType | 'all', pantryNames);
    }, [activeTab, favorites, getRecipesByMealType, pantryNames]);

    const hasPantryItems = pantryItems.length > 0;

    const handleAddToShoppingList = async () => {
        if (!selectedRecipe) return;
        const missing = getMissingIngredients(selectedRecipe, pantryNames);
        if (missing.length === 0) return;

        setAddingToShop(true);
        try {
            await addItems(missing.map(m => ({
                name: m.name,
                quantity: String(m.quantity),
                unit: m.unit,
                category: 'Recipe Ingredients'
            })));
        } catch (error) {
            console.error('Failed to add items to shopping list', error);
        } finally {
            setAddingToShop(false);
        }
    };

    useEffect(() => {
        generateRecipes({ ethnicity: 'indian' });
        loadFavorites();
    }, []);

    const handleRefresh = useCallback(() => {
        if (activeTab === 'favorites') {
            loadFavorites();
        } else {
            generateRecipes({ ethnicity: 'indian' });
        }
    }, [generateRecipes, loadFavorites, activeTab]);

    const getAvailabilityColor = (percentage: number) => {
        if (percentage >= 80) return colors.success;
        if (percentage >= 50) return colors.warning;
        return colors.error;
    };

    const getMealTypeLabel = (mealType: string): string => {
        if (!mealType) return '';
        return mealType.charAt(0).toUpperCase() + mealType.slice(1);
    };

    const renderTabs = () => (
        <View style={styles.tabsWrapper}>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.tabsContainer}
            >
                {TABS.map((tab) => {
                    const isActive = activeTab === tab.id;
                    return (
                        <TouchableOpacity
                            key={tab.id}
                            style={[styles.tab, isActive && styles.tabActive]}
                            onPress={() => setActiveTab(tab.id as TabType | 'favorites')}
                            activeOpacity={0.7}
                        >
                            <Ionicons
                                name={tab.icon as any}
                                size={16}
                                color={isActive ? colors.surface : colors.textSecondary}
                            />
                            <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                                {tab.label}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>
        </View>
    );

    const renderRecipeCard = ({ item, index }: { item: Recipe; index: number }) => {
        const availability = calculateAvailability(item, pantryNames);
        const availabilityColor = getAvailabilityColor(availability);
        const missingCount = getMissingIngredients(item, pantryNames).length;
        const isLeftCard = index % 2 === 0;
        const isFav = isFavorite(item.id);

        return (
            <TouchableOpacity
                style={[styles.recipeCard, { marginRight: isLeftCard ? spacing.md : 0 }]}
                onPress={() => setSelectedRecipe(item)}
                activeOpacity={0.85}
            >
                <View style={styles.imageContainer}>
                    <Image
                        source={{
                            uri: item.imageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400',
                        }}
                        style={styles.recipeImage}
                        resizeMode="cover"
                    />
                    <LinearGradient
                        colors={['transparent', 'rgba(0,0,0,0.6)']}
                        style={styles.imageOverlay}
                    />
                    <View style={styles.timeOverlay}>
                        <Ionicons name="time-outline" size={12} color="#fff" />
                        <Text style={styles.timeText}>{getTotalTime(item)} min</Text>
                    </View>
                    <TouchableOpacity
                        style={styles.favButton}
                        onPress={(e) => {
                            e.stopPropagation();
                            toggleFavorite(item);
                        }}
                    >
                        <Ionicons
                            name={isFav ? "heart" : "heart-outline"}
                            size={18}
                            color={isFav ? colors.error : "#fff"}
                        />
                    </TouchableOpacity>
                </View>

                <View style={styles.recipeContent}>
                    <View style={styles.mealTypeBadge}>
                        <Text style={styles.mealTypeBadgeText}>
                            {getMealTypeLabel(item.mealType)}
                        </Text>
                    </View>
                    <Text style={styles.recipeName} numberOfLines={2}>
                        {item.name}
                    </Text>
                    <View style={styles.cardFooter}>
                        <View style={styles.availabilityRow}>
                            <View style={styles.availabilityBarContainer}>
                                <View
                                    style={[
                                        styles.availabilityBar,
                                        { width: `${availability}%`, backgroundColor: availabilityColor },
                                    ]}
                                />
                            </View>
                            <Text style={[styles.availabilityText, { color: availabilityColor }]}>
                                {Math.round(availability)}%
                            </Text>
                        </View>
                        {missingCount > 0 && (
                            <Text style={styles.missingText}>+{missingCount} ingredients needed</Text>
                        )}
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    const renderRecipeModal = () => {
        if (!selectedRecipe) return null;

        const missing = getMissingIngredients(selectedRecipe, pantryNames);
        const available = getAvailableIngredients(selectedRecipe, pantryNames);
        const availability = calculateAvailability(selectedRecipe, pantryNames);
        const availabilityColor = getAvailabilityColor(availability);
        const isFav = isFavorite(selectedRecipe.id);

        return (
            <Modal
                visible={!!selectedRecipe}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() => setSelectedRecipe(null)}
            >
                <SafeAreaView style={styles.modalContainer}>
                    <View style={styles.modalHeader}>
                        <TouchableOpacity
                            style={styles.closeButton}
                            onPress={() => setSelectedRecipe(null)}
                        >
                            <Ionicons name="close" size={24} color={colors.textPrimary} />
                        </TouchableOpacity>
                        <Text style={styles.modalHeaderTitle}>Recipe</Text>
                        <TouchableOpacity
                            style={styles.closeButton}
                            onPress={() => toggleFavorite(selectedRecipe)}
                        >
                            <Ionicons
                                name={isFav ? "heart" : "heart-outline"}
                                size={24}
                                color={isFav ? colors.error : colors.textPrimary}
                            />
                        </TouchableOpacity>
                    </View>

                    <ScrollView
                        style={styles.modalContent}
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.modalContentContainer}
                    >
                        <Image
                            source={{
                                uri: selectedRecipe.imageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600',
                            }}
                            style={styles.modalImage}
                            resizeMode="cover"
                        />

                        <View style={styles.modalBody}>
                            <View style={styles.modalMealBadge}>
                                <Text style={styles.modalMealBadgeText}>
                                    {getMealTypeLabel(selectedRecipe.mealType)}
                                </Text>
                            </View>
                            <Text style={styles.modalRecipeName}>{selectedRecipe.name}</Text>

                            {/* Stats Row */}
                            <View style={styles.statsRow}>
                                <View style={styles.statItem}>
                                    <Ionicons name="time-outline" size={20} color={colors.primary} />
                                    <Text style={styles.statValue}>{getTotalTime(selectedRecipe)} min</Text>
                                    <Text style={styles.statLabel}>Total</Text>
                                </View>
                                <View style={styles.statItem}>
                                    <Ionicons name="people-outline" size={20} color={colors.primary} />
                                    <Text style={styles.statValue}>{selectedRecipe.servings}</Text>
                                    <Text style={styles.statLabel}>Servings</Text>
                                </View>
                                <View style={styles.statItem}>
                                    <Ionicons name="speedometer-outline" size={20} color={colors.primary} />
                                    <Text style={styles.statValue}>{selectedRecipe.difficulty}</Text>
                                    <Text style={styles.statLabel}>Level</Text>
                                </View>
                            </View>

                            {/* Availability Banner */}
                            <View style={[styles.availabilityBanner, { borderLeftColor: availabilityColor }]}>
                                <View style={styles.availabilityBannerContent}>
                                    <Text style={[styles.availabilityBannerPercent, { color: availabilityColor }]}>
                                        {Math.round(availability)}%
                                    </Text>
                                    <View>
                                        <Text style={styles.availabilityBannerTitle}>Ingredients Available</Text>
                                        <Text style={styles.availabilityBannerSubtitle}>
                                            {available.length} of {selectedRecipe.ingredients.length} in pantry
                                        </Text>
                                    </View>
                                </View>
                            </View>

                            {/* Ingredients Section */}
                            <Text style={styles.sectionTitle}>Ingredients</Text>

                            {available.length > 0 && (
                                <View style={styles.ingredientGroup}>
                                    <View style={styles.ingredientGroupHeader}>
                                        <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                                        <Text style={styles.ingredientGroupTitle}>You Have ({available.length})</Text>
                                    </View>
                                    {available.map((ing, idx) => (
                                        <View key={idx} style={styles.ingredientItem}>
                                            <Text style={styles.ingredientText}>
                                                • {getIngredientDisplayText(ing)}
                                            </Text>
                                        </View>
                                    ))}
                                </View>
                            )}

                            {missing.length > 0 && (
                                <View style={[styles.ingredientGroup, styles.ingredientGroupMissing]}>
                                    <View style={styles.ingredientGroupHeader}>
                                        <Ionicons name="cart-outline" size={16} color={colors.error} />
                                        <Text style={[styles.ingredientGroupTitle, { color: colors.error }]}>
                                            Need to Get ({missing.length})
                                        </Text>
                                    </View>
                                    {missing.map((ing, idx) => (
                                        <View key={idx} style={styles.ingredientItem}>
                                            <Text style={[styles.ingredientText, { color: colors.textSecondary }]}>
                                                • {getIngredientDisplayText(ing)}
                                            </Text>
                                        </View>
                                    ))}
                                    <View style={styles.tipCard}>
                                        <Ionicons name="bulb-outline" size={18} color={colors.warning} />
                                        <Text style={styles.tipText}>
                                            If you had {missing.slice(0, 2).map((m) => m.name).join(' & ')}
                                            {missing.length > 2 ? ` (+${missing.length - 2} more)` : ''}, you could make this!
                                        </Text>
                                    </View>

                                    <TouchableOpacity
                                        style={styles.addToShopButton}
                                        onPress={handleAddToShoppingList}
                                        disabled={addingToShop}
                                    >
                                        {addingToShop ? (
                                            <ActivityIndicator size="small" color={colors.primary} />
                                        ) : (
                                            <>
                                                <Ionicons name="cart-outline" size={20} color={colors.primary} />
                                                <Text style={styles.addToShopText}>Add Missing to Shopping List</Text>
                                            </>
                                        )}
                                    </TouchableOpacity>
                                </View>
                            )}

                            {/* Instructions */}
                            <Text style={styles.sectionTitle}>Instructions</Text>
                            {selectedRecipe.instructions.map((step, idx) => (
                                <View key={idx} style={styles.stepItem}>
                                    <View style={styles.stepNumberBg}>
                                        <Text style={styles.stepNumber}>{idx + 1}</Text>
                                    </View>
                                    <Text style={styles.stepText}>{step}</Text>
                                </View>
                            ))}
                        </View>
                    </ScrollView>
                </SafeAreaView>
            </Modal>
        );
    };

    const renderEmptyState = () => (
        <View style={styles.emptyContainer}>
            <View style={styles.emptyIconBg}>
                <Ionicons name="restaurant-outline" size={48} color={colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>
                {activeTab === 'favorites' ? 'No Favorites Yet' : 'No Recipes Found'}
            </Text>
            <Text style={styles.emptySubtitle}>
                {activeTab === 'favorites'
                    ? 'Heart recipes you like to save them here!'
                    : activeTab === 'all'
                        ? 'Pull down to discover recipes'
                        : `No ${activeTab} recipes available`}
            </Text>
        </View>
    );

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Recipes</Text>
                <Text style={styles.headerSubtitle}>
                    {activeTab === 'favorites'
                        ? `${filteredRecipes.length} saved recipes`
                        : hasPantryItems
                            ? `${filteredRecipes.length} recipes based on your pantry`
                            : 'Discover new recipes to try'}
                </Text>
            </View>

            {renderTabs()}

            {isLoading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={colors.primary} />
                    <Text style={styles.loadingText}>Loading recipes...</Text>
                </View>
            ) : (
                <FlatList
                    data={filteredRecipes}
                    keyExtractor={(item) => item.id}
                    renderItem={renderRecipeCard}
                    numColumns={2}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                    ListEmptyComponent={renderEmptyState}
                    refreshControl={
                        <RefreshControl
                            refreshing={isLoading}
                            onRefresh={handleRefresh}
                            tintColor={colors.primary}
                        />
                    }
                />
            )}

            {renderRecipeModal()}
        </SafeAreaView>
    );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    header: {
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.sm,
        paddingBottom: spacing.md,
    },
    headerTitle: {
        ...typography.h2,
        color: colors.textPrimary,
    },
    headerSubtitle: {
        ...typography.bodySmall,
        color: colors.textSecondary,
        marginTop: 2,
    },

    // Tabs
    tabsWrapper: {
        height: 44,
    },
    tabsContainer: {
        paddingHorizontal: spacing.lg,
        gap: spacing.sm,
        alignItems: 'center',
    },
    tab: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        marginRight: spacing.sm,
    },
    tabActive: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    tabText: {
        ...typography.labelMedium,
        color: colors.textSecondary,
    },
    tabTextActive: {
        color: colors.surface,
    },

    // List
    listContent: {
        paddingHorizontal: spacing.lg,
        paddingBottom: 100,
    },

    // Recipe Card
    recipeCard: {
        width: CARD_WIDTH,
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        marginBottom: spacing.md,
        overflow: 'hidden',
        ...shadows.sm,
    },
    imageContainer: {
        position: 'relative',
        height: 120,
    },
    recipeImage: {
        width: '100%',
        height: '100%',
        backgroundColor: colors.cardBackground,
    },
    imageOverlay: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 50,
    },
    timeOverlay: {
        position: 'absolute',
        bottom: 8,
        right: 8,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: 'rgba(0,0,0,0.5)',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 8,
    },
    timeText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#fff',
    },
    favButton: {
        position: 'absolute',
        top: 8,
        right: 8,
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    recipeContent: {
        padding: spacing.sm,
    },
    mealTypeBadge: {
        backgroundColor: `${colors.primary}20`, // Light version of primary
        paddingHorizontal: 4,
        paddingVertical: 0,
        borderRadius: 4,
        alignSelf: 'flex-start',
        marginBottom: 2,
    },
    mealTypeBadgeText: {
        fontSize: 8,
        fontWeight: '600',
        color: colors.primary,
        textTransform: 'uppercase',
        lineHeight: 12,
    },
    recipeName: {
        ...typography.labelMedium,
        color: colors.textPrimary,
        marginBottom: 8,
        lineHeight: 18,
    },
    cardFooter: {
        gap: 4,
    },
    availabilityRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    availabilityBarContainer: {
        flex: 1,
        height: 4,
        backgroundColor: colors.cardBackground,
        borderRadius: 2,
        overflow: 'hidden',
    },
    availabilityBar: {
        height: '100%',
        borderRadius: 2,
    },
    availabilityText: {
        fontSize: 11,
        fontWeight: '700',
    },
    missingText: {
        fontSize: 10,
        color: colors.textTertiary,
    },

    // Loading
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        ...typography.bodyMedium,
        color: colors.textSecondary,
        marginTop: spacing.md,
    },

    // Empty State
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 80,
    },
    emptyIconBg: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: `${colors.primary}15`,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.lg,
    },
    emptyTitle: {
        ...typography.h3,
        marginBottom: 8,
        color: colors.textPrimary,
    },
    emptySubtitle: {
        ...typography.bodyMedium,
        color: colors.textSecondary,
        textAlign: 'center',
    },

    // Modal
    modalContainer: {
        flex: 1,
        backgroundColor: colors.background,
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    closeButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalHeaderTitle: {
        ...typography.labelLarge,
        color: colors.textPrimary,
    },
    modalContent: {
        flex: 1,
    },
    modalContentContainer: {
        paddingBottom: 40,
    },
    modalImage: {
        width: '100%',
        height: 220,
        backgroundColor: colors.cardBackground,
    },
    modalBody: {
        padding: spacing.lg,
    },
    modalMealBadge: {
        backgroundColor: colors.primary,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        alignSelf: 'flex-start',
        marginBottom: 8,
    },
    modalMealBadgeText: {
        fontSize: 11,
        fontWeight: '700',
        color: colors.surface,
        textTransform: 'uppercase',
    },
    modalRecipeName: {
        ...typography.h2,
        color: colors.textPrimary,
        marginBottom: spacing.md,
    },

    // Stats
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        backgroundColor: colors.cardBackground,
        borderRadius: radius.lg,
        padding: spacing.md,
        marginBottom: spacing.lg,
    },
    statItem: {
        alignItems: 'center',
    },
    statValue: {
        ...typography.labelMedium,
        color: colors.textPrimary,
        marginTop: 4,
    },
    statLabel: {
        ...typography.bodySmall,
        color: colors.textSecondary,
        fontSize: 11,
    },

    // Availability Banner
    availabilityBanner: {
        backgroundColor: colors.surface,
        borderRadius: radius.md,
        borderLeftWidth: 4,
        padding: spacing.md,
        marginBottom: spacing.lg,
        ...shadows.sm,
    },
    availabilityBannerContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
    },
    availabilityBannerPercent: {
        fontSize: 28,
        fontWeight: '700',
    },
    availabilityBannerTitle: {
        ...typography.labelMedium,
        color: colors.textPrimary,
    },
    availabilityBannerSubtitle: {
        ...typography.bodySmall,
        color: colors.textSecondary,
    },

    // Sections
    sectionTitle: {
        ...typography.h4,
        color: colors.textPrimary,
        marginBottom: spacing.md,
    },

    // Ingredients
    ingredientGroup: {
        backgroundColor: colors.surface,
        borderRadius: radius.md,
        padding: spacing.md,
        marginBottom: spacing.md,
        ...shadows.sm,
    },
    ingredientGroupMissing: {
        backgroundColor: `${colors.error}08`,
    },
    ingredientGroupHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: spacing.sm,
    },
    ingredientGroupTitle: {
        ...typography.labelMedium,
        color: colors.success,
    },
    ingredientItem: {
        paddingVertical: 4,
        paddingLeft: 4,
    },
    ingredientText: {
        ...typography.bodyMedium,
        color: colors.textPrimary,
    },
    tipCard: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 8,
        backgroundColor: `${colors.warning}15`,
        borderRadius: radius.md,
        padding: spacing.sm,
        marginTop: spacing.sm,
    },
    tipText: {
        ...typography.bodySmall,
        color: colors.textSecondary,
        flex: 1,
    },

    // Steps
    stepItem: {
        flexDirection: 'row',
        marginBottom: spacing.md,
    },
    stepNumberBg: {
        width: 26,
        height: 26,
        borderRadius: 13,
        backgroundColor: colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.md,
    },
    stepNumber: {
        ...typography.labelMedium,
        color: colors.surface,
        fontSize: 13,
    },
    stepText: {
        ...typography.bodyMedium,
        color: colors.textPrimary,
        flex: 1,
        lineHeight: 22,
    },
    addToShopButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.primary,
        borderRadius: radius.md,
        padding: spacing.md,
        marginTop: spacing.md,
    },
    addToShopText: {
        ...typography.labelMedium,
        color: colors.primary,
    },
});

