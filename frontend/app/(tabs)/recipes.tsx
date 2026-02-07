import { useEffect, useState } from 'react';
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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Colors from '@/theme/colors';
import { typography } from '@/theme/typography';
import { spacing, radius, shadows } from '@/theme/spacing';
import { useRecipeStore } from '@/stores/recipe-store';
import { usePantryStore } from '@/stores/pantry-store';
import { Recipe, getTotalTime, calculateAvailability, getMissingIngredients, getIngredientDisplayText } from '@/types/recipe';

export default function RecipesScreen() {
    const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
    const { recipes, isLoading, generateRecipes, getRecommendedRecipes } = useRecipeStore();
    const { items: pantryItems } = usePantryStore();

    const pantryNames = pantryItems.map(i => i.name);
    const recommendedRecipes = getRecommendedRecipes(pantryNames);

    useEffect(() => {
        generateRecipes({ ethnicity: 'indian' });
    }, []);

    const getAvailabilityColor = (percentage: number) => {
        if (percentage >= 80) return Colors.success;
        if (percentage >= 50) return Colors.warning;
        return Colors.error;
    };

    const renderRecipeCard = ({ item }: { item: Recipe }) => {
        const availability = calculateAvailability(item, pantryNames);
        const availabilityColor = getAvailabilityColor(availability);

        return (
            <TouchableOpacity
                style={styles.recipeCard}
                onPress={() => setSelectedRecipe(item)}
                activeOpacity={0.7}
            >
                <Image
                    source={{ uri: item.imageUrl || 'https://via.placeholder.com/300x200' }}
                    style={styles.recipeImage}
                    resizeMode="cover"
                />
                <View style={styles.recipeContent}>
                    <Text style={styles.recipeName} numberOfLines={2}>
                        {item.name}
                    </Text>
                    <View style={styles.recipeInfo}>
                        <View style={styles.infoItem}>
                            <Ionicons name="time-outline" size={14} color={Colors.textSecondary} />
                            <Text style={styles.infoText}>{getTotalTime(item)} min</Text>
                        </View>
                        <View style={styles.infoItem}>
                            <Ionicons name="restaurant-outline" size={14} color={Colors.textSecondary} />
                            <Text style={styles.infoText}>{item.difficulty}</Text>
                        </View>
                    </View>
                    <View style={styles.availabilityContainer}>
                        <View style={styles.availabilityBar}>
                            <View
                                style={[
                                    styles.availabilityFill,
                                    { width: `${availability}%`, backgroundColor: availabilityColor },
                                ]}
                            />
                        </View>
                        <Text style={[styles.availabilityText, { color: availabilityColor }]}>
                            {Math.round(availability)}% available
                        </Text>
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    const renderRecipeModal = () => {
        if (!selectedRecipe) return null;

        const missing = getMissingIngredients(selectedRecipe, pantryNames);

        return (
            <Modal
                visible={!!selectedRecipe}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() => setSelectedRecipe(null)}
            >
                <SafeAreaView style={styles.modalContainer}>
                    <View style={styles.modalHeader}>
                        <TouchableOpacity onPress={() => setSelectedRecipe(null)}>
                            <Ionicons name="close" size={28} color={Colors.textPrimary} />
                        </TouchableOpacity>
                        <Text style={styles.modalTitle}>Recipe Details</Text>
                        <View style={{ width: 28 }} />
                    </View>

                    <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
                        <Image
                            source={{ uri: selectedRecipe.imageUrl || 'https://via.placeholder.com/400x250' }}
                            style={styles.modalImage}
                            resizeMode="cover"
                        />

                        <View style={styles.modalBody}>
                            <Text style={styles.modalRecipeName}>{selectedRecipe.name}</Text>

                            <View style={styles.modalInfoRow}>
                                <View style={styles.modalInfoItem}>
                                    <Ionicons name="time-outline" size={20} color={Colors.primary} />
                                    <Text style={styles.modalInfoLabel}>Total Time</Text>
                                    <Text style={styles.modalInfoValue}>{getTotalTime(selectedRecipe)} min</Text>
                                </View>
                                <View style={styles.modalInfoItem}>
                                    <Ionicons name="people-outline" size={20} color={Colors.primary} />
                                    <Text style={styles.modalInfoLabel}>Servings</Text>
                                    <Text style={styles.modalInfoValue}>{selectedRecipe.servings}</Text>
                                </View>
                                <View style={styles.modalInfoItem}>
                                    <Ionicons name="speedometer-outline" size={20} color={Colors.primary} />
                                    <Text style={styles.modalInfoLabel}>Difficulty</Text>
                                    <Text style={styles.modalInfoValue}>{selectedRecipe.difficulty}</Text>
                                </View>
                            </View>

                            {/* Ingredients */}
                            <Text style={styles.sectionTitle}>Ingredients</Text>
                            {selectedRecipe.ingredients.map((ing, idx) => {
                                const isAvailable = pantryNames.some(p =>
                                    p.toLowerCase().includes(ing.name.toLowerCase())
                                );
                                return (
                                    <View key={idx} style={styles.ingredientRow}>
                                        <Ionicons
                                            name={isAvailable ? 'checkmark-circle' : 'close-circle'}
                                            size={20}
                                            color={isAvailable ? Colors.success : Colors.error}
                                        />
                                        <Text style={[styles.ingredientText, !isAvailable && styles.ingredientMissing]}>
                                            {getIngredientDisplayText(ing)}
                                        </Text>
                                    </View>
                                );
                            })}

                            {missing.length > 0 && (
                                <View style={styles.missingBox}>
                                    <Text style={styles.missingTitle}>Missing Ingredients ({missing.length})</Text>
                                    <Text style={styles.missingText}>
                                        {missing.map(m => m.name).join(', ')}
                                    </Text>
                                </View>
                            )}

                            {/* Instructions */}
                            <Text style={styles.sectionTitle}>Instructions</Text>
                            {selectedRecipe.instructions.map((step, idx) => (
                                <View key={idx} style={styles.stepRow}>
                                    <View style={styles.stepNumber}>
                                        <Text style={styles.stepNumberText}>{idx + 1}</Text>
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

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Recipes</Text>
                <Text style={styles.headerSubtitle}>Based on your pantry</Text>
            </View>

            {isLoading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                    <Text style={styles.loadingText}>Finding recipes...</Text>
                </View>
            ) : (
                <FlatList
                    data={recommendedRecipes}
                    keyExtractor={(item) => item.id}
                    renderItem={renderRecipeCard}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                />
            )}

            {renderRecipeModal()}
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
        marginTop: spacing.xs,
    },
    listContent: {
        padding: spacing.lg,
        paddingTop: spacing.sm,
    },
    recipeCard: {
        backgroundColor: Colors.surface,
        borderRadius: radius.lg,
        marginBottom: spacing.md,
        overflow: 'hidden',
        ...shadows.md,
    },
    recipeImage: {
        width: '100%',
        height: 140,
        backgroundColor: Colors.cardBackground,
    },
    recipeContent: {
        padding: spacing.md,
    },
    recipeName: {
        ...typography.h4,
        marginBottom: spacing.sm,
    },
    recipeInfo: {
        flexDirection: 'row',
        gap: spacing.lg,
        marginBottom: spacing.sm,
    },
    infoItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    infoText: {
        ...typography.bodySmall,
        color: Colors.textSecondary,
    },
    availabilityContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    availabilityBar: {
        flex: 1,
        height: 6,
        backgroundColor: Colors.cardBackground,
        borderRadius: 3,
        overflow: 'hidden',
    },
    availabilityFill: {
        height: '100%',
        borderRadius: 3,
    },
    availabilityText: {
        ...typography.labelSmall,
        minWidth: 80,
        textAlign: 'right',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        ...typography.bodyMedium,
        color: Colors.textSecondary,
        marginTop: spacing.md,
    },
    // Modal styles
    modalContainer: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    modalTitle: {
        ...typography.labelLarge,
    },
    modalContent: {
        flex: 1,
    },
    modalImage: {
        width: '100%',
        height: 220,
        backgroundColor: Colors.cardBackground,
    },
    modalBody: {
        padding: spacing.lg,
    },
    modalRecipeName: {
        ...typography.h2,
        marginBottom: spacing.lg,
    },
    modalInfoRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        backgroundColor: Colors.cardBackground,
        borderRadius: radius.lg,
        padding: spacing.lg,
        marginBottom: spacing.lg,
    },
    modalInfoItem: {
        alignItems: 'center',
    },
    modalInfoLabel: {
        ...typography.bodySmall,
        color: Colors.textSecondary,
        marginTop: spacing.xs,
    },
    modalInfoValue: {
        ...typography.labelMedium,
        marginTop: 2,
    },
    sectionTitle: {
        ...typography.h4,
        marginTop: spacing.lg,
        marginBottom: spacing.md,
    },
    ingredientRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        marginBottom: spacing.sm,
    },
    ingredientText: {
        ...typography.bodyMedium,
        flex: 1,
    },
    ingredientMissing: {
        color: Colors.textSecondary,
    },
    missingBox: {
        backgroundColor: `${Colors.error}10`,
        borderRadius: radius.md,
        padding: spacing.md,
        marginTop: spacing.md,
    },
    missingTitle: {
        ...typography.labelMedium,
        color: Colors.error,
        marginBottom: spacing.xs,
    },
    missingText: {
        ...typography.bodySmall,
        color: Colors.textSecondary,
    },
    stepRow: {
        flexDirection: 'row',
        marginBottom: spacing.md,
    },
    stepNumber: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.md,
    },
    stepNumberText: {
        ...typography.labelMedium,
        color: 'white',
    },
    stepText: {
        ...typography.bodyMedium,
        flex: 1,
        lineHeight: 22,
    },
});
