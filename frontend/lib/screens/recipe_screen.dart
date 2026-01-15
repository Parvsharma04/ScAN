import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';
import '../core/theme/app_theme.dart';
import '../providers/recipe_provider.dart';
import '../providers/pantry_provider.dart';
import '../models/recipe.dart';

class RecipeScreen extends ConsumerWidget {
  const RecipeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final recommendedRecipes = ref.watch(recommendedRecipesProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Recipes'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            tooltip: 'Refresh Recipes',
            onPressed: () async {
              // Show loading indicator
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  content: Text('Generating new recipes...'),
                  duration: Duration(seconds: 2),
                ),
              );
              
              // Trigger recipe generation from backend
              await ref.read(recipeProvider.notifier).generateRecipesFromBackend(
                ethnicity: 'indian',
              );
            },
          ),
          IconButton(
            icon: const Icon(Icons.filter_list),
            onPressed: () {
              // Show filter options
              _showFilterDialog(context, ref);
            },
          ),
        ],
      ),
      body: recommendedRecipes.isEmpty
          ? _buildEmptyState(context, ref)
          : _buildRecipeList(context, ref, recommendedRecipes),
    );
  }

  void _showFilterDialog(BuildContext context, WidgetRef ref) {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Recipe Filters'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              title: const Text('Indian Cuisine'),
              leading: const Icon(Icons.restaurant),
              onTap: () {
                Navigator.pop(context);
                ref.read(recipeProvider.notifier).generateRecipesFromBackend(
                  ethnicity: 'indian',
                );
              },
            ),
            ListTile(
              title: const Text('Quick Meals (< 30 min)'),
              leading: const Icon(Icons.timer),
              onTap: () {
                Navigator.pop(context);
                ref.read(recipeProvider.notifier).generateRecipesFromBackend(
                  dishType: 'quick',
                );
              },
            ),
            ListTile(
              title: const Text('Vegetarian'),
              leading: const Icon(Icons.eco),
              onTap: () {
                Navigator.pop(context);
                ref.read(recipeProvider.notifier).generateRecipesFromBackend(
                  dietaryRestrictions: ['vegetarian'],
                );
              },
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cancel'),
          ),
        ],
      ),
    );
  }

  Widget _buildEmptyState(BuildContext context, WidgetRef ref) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(AppSpacing.lg),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              Icons.restaurant_outlined,
              size: 120,
              color: AppColors.textTertiary,
            ),
            const SizedBox(height: AppSpacing.lg),
            Text(
              'No recipes available',
              style: AppTypography.h3.copyWith(
                color: AppColors.textSecondary,
              ),
            ),
            const SizedBox(height: AppSpacing.sm),
            Text(
              'Add items to your pantry or tap the button below to generate recipes',
              style: AppTypography.bodyMedium.copyWith(
                color: AppColors.textTertiary,
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: AppSpacing.xl),
            ElevatedButton.icon(
              onPressed: () async {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('Generating recipes...'),
                    duration: Duration(seconds: 2),
                  ),
                );
                await ref.read(recipeProvider.notifier).generateRecipesFromBackend(
                  ethnicity: 'indian',
                );
              },
              icon: const Icon(Icons.auto_awesome),
              label: const Text('Generate Recipes'),
              style: ElevatedButton.styleFrom(
                padding: const EdgeInsets.symmetric(
                  horizontal: AppSpacing.xl,
                  vertical: AppSpacing.md,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildRecipeList(
    BuildContext context,
    WidgetRef ref,
    List<Recipe> recipes,
  ) {
    final pantryItems = ref.watch(pantryProvider).map((item) => item.name).toList();

    return ListView.builder(
      padding: const EdgeInsets.all(AppSpacing.md),
      itemCount: recipes.length,
      itemBuilder: (context, index) {
        final recipe = recipes[index];
        final availability = recipe.calculateAvailability(pantryItems);
        
        return _buildRecipeCard(context, recipe, availability);
      },
    );
  }

  Widget _buildRecipeCard(
    BuildContext context,
    Recipe recipe,
    double availability,
  ) {
    return Container(
      margin: const EdgeInsets.only(bottom: AppSpacing.md),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        boxShadow: [AppShadows.md],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Recipe Image
          Container(
            height: 200,
            decoration: BoxDecoration(
              color: AppColors.cardBackground,
              borderRadius: const BorderRadius.vertical(
                top: Radius.circular(AppRadius.lg),
              ),
            ),
            child: Stack(
              children: [
                Center(
                  child: Icon(
                    Icons.restaurant,
                    size: 80,
                    color: AppColors.textTertiary,
                  ),
                ),
                // Availability badge
                Positioned(
                  top: AppSpacing.md,
                  right: AppSpacing.md,
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: AppSpacing.sm,
                      vertical: AppSpacing.xs,
                    ),
                    decoration: BoxDecoration(
                      color: _getAvailabilityColor(availability),
                      borderRadius: BorderRadius.circular(AppRadius.full),
                    ),
                    child: Text(
                      '${availability.toInt()}% available',
                      style: AppTypography.labelSmall.copyWith(
                        color: Colors.white,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),

          // Recipe Details
          Padding(
            padding: const EdgeInsets.all(AppSpacing.md),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  recipe.name,
                  style: AppTypography.h3,
                ),
                const SizedBox(height: AppSpacing.sm),
                Row(
                  children: [
                    Icon(
                      Icons.access_time,
                      size: 16,
                      color: AppColors.textSecondary,
                    ),
                    const SizedBox(width: AppSpacing.xs),
                    Text(
                      '${recipe.totalTimeMinutes} mins',
                      style: AppTypography.bodySmall,
                    ),
                    const SizedBox(width: AppSpacing.md),
                    Icon(
                      Icons.person,
                      size: 16,
                      color: AppColors.textSecondary,
                    ),
                    const SizedBox(width: AppSpacing.xs),
                    Text(
                      '${recipe.servings} servings',
                      style: AppTypography.bodySmall,
                    ),
                    const SizedBox(width: AppSpacing.md),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: AppSpacing.sm,
                        vertical: 2,
                      ),
                      decoration: BoxDecoration(
                        color: AppColors.accent.withOpacity(0.2),
                        borderRadius: BorderRadius.circular(AppRadius.sm),
                      ),
                      child: Text(
                        recipe.difficulty,
                        style: AppTypography.labelSmall.copyWith(
                          color: AppColors.accentDark,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: AppSpacing.md),
                Row(
                  children: [
                    Expanded(
                      child: ElevatedButton.icon(
                        onPressed: () {
                          _showRecipeDetails(context, recipe);
                        },
                        icon: const Icon(Icons.restaurant_menu, size: 20),
                        label: const Text('View Recipe'),
                      ),
                    ),
                    if (availability < 100) ...[
                      const SizedBox(width: AppSpacing.sm),
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: () {
                            _showOrderMissingItems(context, recipe);
                          },
                          icon: const Icon(Icons.shopping_cart, size: 20),
                          label: const Text('Order Items'),
                          style: OutlinedButton.styleFrom(
                            foregroundColor: AppColors.primary,
                            side: const BorderSide(color: AppColors.primary),
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Color _getAvailabilityColor(double availability) {
    if (availability >= 80) return AppColors.success;
    if (availability >= 50) return AppColors.warning;
    return AppColors.error;
  }

  void _showRecipeDetails(BuildContext context, Recipe recipe) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) => DraggableScrollableSheet(
        initialChildSize: 0.7,
        minChildSize: 0.5,
        maxChildSize: 0.95,
        builder: (context, scrollController) => Container(
          decoration: const BoxDecoration(
            color: AppColors.surface,
            borderRadius: BorderRadius.vertical(
              top: Radius.circular(AppRadius.xl),
            ),
          ),
          child: Column(
            children: [
              // Handle
              Container(
                margin: const EdgeInsets.symmetric(vertical: AppSpacing.sm),
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: AppColors.border,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
              Expanded(
                child: ListView(
                  controller: scrollController,
                  padding: const EdgeInsets.all(AppSpacing.lg),
                  children: [
                    Text(
                      recipe.name,
                      style: AppTypography.h2,
                    ),
                    const SizedBox(height: AppSpacing.lg),
                    Text(
                      'Ingredients',
                      style: AppTypography.h4,
                    ),
                    const SizedBox(height: AppSpacing.sm),
                    ...recipe.ingredients.map((ingredient) => Padding(
                          padding: const EdgeInsets.symmetric(
                            vertical: AppSpacing.xs,
                          ),
                          child: Row(
                            children: [
                              const Icon(
                                Icons.circle,
                                size: 8,
                                color: AppColors.primary,
                              ),
                              const SizedBox(width: AppSpacing.sm),
                              Expanded(
                                child: Text(
                                  ingredient.displayText,
                                  style: AppTypography.bodyMedium,
                                ),
                              ),
                            ],
                          ),
                        )),
                    const SizedBox(height: AppSpacing.lg),
                    Text(
                      'Instructions',
                      style: AppTypography.h4,
                    ),
                    const SizedBox(height: AppSpacing.sm),
                    ...recipe.instructions.asMap().entries.map((entry) => Padding(
                          padding: const EdgeInsets.symmetric(
                            vertical: AppSpacing.sm,
                          ),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Container(
                                width: 24,
                                height: 24,
                                decoration: const BoxDecoration(
                                  color: AppColors.primary,
                                  shape: BoxShape.circle,
                                ),
                                child: Center(
                                  child: Text(
                                    '${entry.key + 1}',
                                    style: AppTypography.labelSmall.copyWith(
                                      color: Colors.white,
                                    ),
                                  ),
                                ),
                              ),
                              const SizedBox(width: AppSpacing.sm),
                              Expanded(
                                child: Text(
                                  entry.value,
                                  style: AppTypography.bodyMedium,
                                ),
                              ),
                            ],
                          ),
                        )),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _showOrderMissingItems(BuildContext context, Recipe recipe) {
    // This would show a list of missing items with links to order
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (context) => Container(
        padding: const EdgeInsets.all(AppSpacing.lg),
        decoration: const BoxDecoration(
          color: AppColors.surface,
          borderRadius: BorderRadius.vertical(
            top: Radius.circular(AppRadius.xl),
          ),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Order Missing Items',
              style: AppTypography.h3,
            ),
            const SizedBox(height: AppSpacing.md),
            Text(
              'Order from your favorite grocery app',
              style: AppTypography.bodyMedium.copyWith(
                color: AppColors.textSecondary,
              ),
            ),
            const SizedBox(height: AppSpacing.lg),
            _buildDeliveryAppButton(
              'Zepto',
              'https://www.zeptonow.com',
              Colors.purple,
            ),
            const SizedBox(height: AppSpacing.sm),
            _buildDeliveryAppButton(
              'Blinkit',
              'https://www.blinkit.com',
              Colors.yellow.shade700,
            ),
            const SizedBox(height: AppSpacing.sm),
            _buildDeliveryAppButton(
              'Swiggy Instamart',
              'https://www.swiggy.com/instamart',
              Colors.orange,
            ),
            const SizedBox(height: AppSpacing.lg),
          ],
        ),
      ),
    );
  }

  Widget _buildDeliveryAppButton(String name, String url, Color color) {
    return ElevatedButton(
      onPressed: () async {
        final uri = Uri.parse(url);
        if (await canLaunchUrl(uri)) {
          await launchUrl(uri, mode: LaunchMode.externalApplication);
        }
      },
      style: ElevatedButton.styleFrom(
        backgroundColor: color,
        minimumSize: const Size(double.infinity, 50),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Text('Order on $name'),
          const SizedBox(width: AppSpacing.sm),
          const Icon(Icons.arrow_forward, size: 20),
        ],
      ),
    );
  }
}
