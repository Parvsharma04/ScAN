class Recipe {
  final String id;
  final String name;
  final String imageUrl;
  final int prepTimeMinutes;
  final int cookTimeMinutes;
  final List<RecipeIngredient> ingredients;
  final List<String> instructions;
  final String category;
  final int servings;
  final String difficulty; // easy, medium, hard

  Recipe({
    required this.id,
    required this.name,
    required this.imageUrl,
    required this.prepTimeMinutes,
    required this.cookTimeMinutes,
    required this.ingredients,
    required this.instructions,
    required this.category,
    this.servings = 2,
    this.difficulty = 'medium',
  });

  int get totalTimeMinutes => prepTimeMinutes + cookTimeMinutes;

  double calculateAvailability(List<String> pantryItems) {
    if (ingredients.isEmpty) return 0;
    
    int availableCount = 0;
    for (var ingredient in ingredients) {
      if (pantryItems.any((item) => 
          item.toLowerCase().contains(ingredient.name.toLowerCase()))) {
        availableCount++;
      }
    }
    
    return (availableCount / ingredients.length) * 100;
  }

  List<RecipeIngredient> getMissingIngredients(List<String> pantryItems) {
    return ingredients.where((ingredient) {
      return !pantryItems.any((item) => 
          item.toLowerCase().contains(ingredient.name.toLowerCase()));
    }).toList();
  }
}

class RecipeIngredient {
  final String name;
  final double quantity;
  final String unit;
  final bool optional;

  RecipeIngredient({
    required this.name,
    required this.quantity,
    required this.unit,
    this.optional = false,
  });

  String get displayText {
    return '${quantity} ${unit} ${name}${optional ? ' (optional)' : ''}';
  }
}
