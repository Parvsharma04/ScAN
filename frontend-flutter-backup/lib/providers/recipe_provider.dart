import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/recipe.dart';
import '../services/api_service.dart';
import 'auth_provider.dart';
import 'pantry_provider.dart';

final recipeProvider = StateNotifierProvider<RecipeNotifier, List<Recipe>>((ref) {
  final apiService = ref.watch(apiServiceProvider);
  return RecipeNotifier(apiService);
});

class RecipeNotifier extends StateNotifier<List<Recipe>> {
  final ApiService _apiService;
  
  RecipeNotifier(this._apiService) : super(_demoRecipes);

  // Demo recipes for Indian cuisine (fallback for offline mode)
  static final List<Recipe> _demoRecipes = [
    Recipe(
      id: '1',
      name: 'Aloo Gobi',
      imageUrl: 'https://via.placeholder.com/300x200?text=Aloo+Gobi',
      prepTimeMinutes: 15,
      cookTimeMinutes: 25,
      category: 'Main Course',
      difficulty: 'easy',
      servings: 4,
      ingredients: [
        RecipeIngredient(name: 'Potato', quantity: 2, unit: 'medium'),
        RecipeIngredient(name: 'Cauliflower', quantity: 1, unit: 'head'),
        RecipeIngredient(name: 'Onion', quantity: 1, unit: 'large'),
        RecipeIngredient(name: 'Tomato', quantity: 2, unit: 'medium'),
        RecipeIngredient(name: 'Turmeric', quantity: 1, unit: 'tsp'),
        RecipeIngredient(name: 'Cumin seeds', quantity: 1, unit: 'tsp'),
        RecipeIngredient(name: 'Ginger', quantity: 1, unit: 'inch'),
        RecipeIngredient(name: 'Green chili', quantity: 2, unit: 'pieces'),
      ],
      instructions: [
        'Heat oil in a pan and add cumin seeds',
        'Add chopped onions and sauté until golden',
        'Add ginger, green chili, and tomatoes',
        'Add turmeric and other spices',
        'Add potato and cauliflower pieces',
        'Cover and cook until vegetables are tender',
        'Garnish with coriander and serve hot',
      ],
    ),
    Recipe(
      id: '2',
      name: 'Dal Tadka',
      imageUrl: 'https://via.placeholder.com/300x200?text=Dal+Tadka',
      prepTimeMinutes: 10,
      cookTimeMinutes: 30,
      category: 'Main Course',
      difficulty: 'easy',
      servings: 4,
      ingredients: [
        RecipeIngredient(name: 'Toor dal', quantity: 1, unit: 'cup'),
        RecipeIngredient(name: 'Onion', quantity: 1, unit: 'medium'),
        RecipeIngredient(name: 'Tomato', quantity: 2, unit: 'medium'),
        RecipeIngredient(name: 'Garlic', quantity: 4, unit: 'cloves'),
        RecipeIngredient(name: 'Cumin seeds', quantity: 1, unit: 'tsp'),
        RecipeIngredient(name: 'Turmeric', quantity: 0.5, unit: 'tsp'),
        RecipeIngredient(name: 'Red chili powder', quantity: 1, unit: 'tsp'),
      ],
      instructions: [
        'Pressure cook dal with turmeric and salt',
        'Heat ghee in a pan for tadka',
        'Add cumin seeds and let them crackle',
        'Add garlic, onions, and tomatoes',
        'Add red chili powder',
        'Pour tadka over cooked dal',
        'Garnish with coriander and serve',
      ],
    ),
    Recipe(
      id: '3',
      name: 'Paneer Butter Masala',
      imageUrl: 'https://via.placeholder.com/300x200?text=Paneer+Butter+Masala',
      prepTimeMinutes: 20,
      cookTimeMinutes: 25,
      category: 'Main Course',
      difficulty: 'medium',
      servings: 4,
      ingredients: [
        RecipeIngredient(name: 'Paneer', quantity: 250, unit: 'grams'),
        RecipeIngredient(name: 'Tomato', quantity: 4, unit: 'large'),
        RecipeIngredient(name: 'Onion', quantity: 2, unit: 'medium'),
        RecipeIngredient(name: 'Cashews', quantity: 10, unit: 'pieces'),
        RecipeIngredient(name: 'Butter', quantity: 3, unit: 'tbsp'),
        RecipeIngredient(name: 'Cream', quantity: 0.5, unit: 'cup'),
        RecipeIngredient(name: 'Ginger-garlic paste', quantity: 1, unit: 'tbsp'),
      ],
      instructions: [
        'Make tomato-onion puree',
        'Heat butter in a pan',
        'Add ginger-garlic paste and sauté',
        'Add tomato puree and cook',
        'Add spices and cashew paste',
        'Add paneer cubes',
        'Add cream and simmer',
        'Garnish with kasuri methi',
      ],
    ),
  ];

  Future<void> generateRecipesFromBackend({
    String? dishType,
    String? ethnicity,
    List<String>? dietaryRestrictions,
  }) async {
    try {
      final recipes = await _apiService.generateRecipes(
        dishType: dishType,
        ethnicity: ethnicity,
        dietaryRestrictions: dietaryRestrictions,
      );
      state = recipes.isNotEmpty ? recipes : _demoRecipes;
    } catch (e) {
      print('Recipe generation error: $e');
      // Keep demo recipes on error
      state = _demoRecipes;
    }
  }

  List<Recipe> getRecommendedRecipes(List<String> pantryItems) {
    // Sort recipes by ingredient availability
    final recipes = [...state];
    recipes.sort((a, b) {
      final aAvail = a.calculateAvailability(pantryItems);
      final bAvail = b.calculateAvailability(pantryItems);
      return bAvail.compareTo(aAvail);
    });
    return recipes;
  }

  Recipe? getRecipeById(String id) {
    try {
      return state.firstWhere((recipe) => recipe.id == id);
    } catch (e) {
      return null;
    }
  }
}

final recommendedRecipesProvider = Provider<List<Recipe>>((ref) {
  final recipes = ref.watch(recipeProvider);
  final pantryItems = ref.watch(pantryProvider);
  
  final recipeNotifier = ref.read(recipeProvider.notifier);
  
  // Trigger backend recipe generation when pantry changes
  if (pantryItems.isNotEmpty) {
    Future.microtask(() {
      recipeNotifier.generateRecipesFromBackend(
        ethnicity: 'indian', // Default to Indian cuisine
      );
    });
  }
  
  return recipeNotifier.getRecommendedRecipes(
    pantryItems.map((item) => item.name).toList(),
  );
});
