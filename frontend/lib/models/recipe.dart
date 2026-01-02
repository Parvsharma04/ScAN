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

  // JSON serialization
  factory Recipe.fromJson(Map<String, dynamic> json) {
    return Recipe(
      id: json['id']?.toString() ?? '',
      name: json['name'] as String,
      imageUrl: json['imageUrl'] as String? ?? '',
      prepTimeMinutes: json['prepTime'] as int? ?? 0,
      cookTimeMinutes: json['cookTime'] as int? ?? 0,
      ingredients: (json['ingredients'] as List<dynamic>?)
              ?.map((i) => RecipeIngredient.fromJson(i as Map<String, dynamic>))
              .toList() ??
          [],
      instructions: (json['instructions'] as List<dynamic>?)
              ?.map((i) => i as String)
              .toList() ??
          [],
      category: json['category'] as String? ?? 'Other',
      servings: json['servings'] as int? ?? 2,
      difficulty: json['difficulty'] as String? ?? 'medium',
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'imageUrl': imageUrl,
      'prepTime': prepTimeMinutes,
      'cookTime': cookTimeMinutes,
      'ingredients': ingredients.map((i) => i.toJson()).toList(),
      'instructions': instructions,
      'category': category,
      'servings': servings,
      'difficulty': difficulty,
    };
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

  // JSON serialization
  factory RecipeIngredient.fromJson(Map<String, dynamic> json) {
    return RecipeIngredient(
      name: json['name'] as String,
      quantity: (json['quantity'] as num?)?.toDouble() ?? 1.0,
      unit: json['unit'] as String? ?? '',
      optional: json['optional'] as bool? ?? false,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'name': name,
      'quantity': quantity,
      'unit': unit,
      'optional': optional,
    };
  }
}
