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
    // Parse ingredients from backend format
    List<RecipeIngredient> parseIngredients(dynamic ingredientsData) {
      if (ingredientsData == null) return [];
      
      if (ingredientsData is List) {
        return ingredientsData.map((item) {
          if (item is String) {
            // Simple string format: "2 cups rice"
            return RecipeIngredient.fromString(item);
          } else if (item is Map) {
            return RecipeIngredient.fromJson(item as Map<String, dynamic>);
          }
          return RecipeIngredient(name: item.toString(), quantity: 1, unit: '');
        }).toList();
      }
      return [];
    }

    // Parse instructions from backend format
    List<String> parseInstructions(dynamic instructionsData) {
      if (instructionsData == null) return [];
      
      if (instructionsData is String) {
        // Split by newline or numbered steps
        return instructionsData
            .split(RegExp(r'\n|(?=\d+\.)'))
            .map((s) => s.trim())
            .where((s) => s.isNotEmpty)
            .toList();
      } else if (instructionsData is List) {
        return instructionsData.map((s) => s.toString()).toList();
      }
      return [];
    }

    return Recipe(
      id: json['id']?.toString() ?? '',
      name: json['recipeName'] as String? ?? json['name'] as String? ?? 'Unknown Recipe',
      imageUrl: json['imageUrl'] as String? ?? '',
      prepTimeMinutes: json['prepTime'] as int? ?? 0,
      cookTimeMinutes: json['cookTime'] as int? ?? 0,
      ingredients: parseIngredients(json['ingredientsUsed'] ?? json['ingredients']),
      instructions: parseInstructions(json['instructions']),
      category: json['cuisine'] as String? ?? json['category'] as String? ?? 'Other',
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

  // Parse from string format like "2 cups rice" or "butter"
  factory RecipeIngredient.fromString(String text) {
    final trimmed = text.trim();
    
    // Try to match pattern: "quantity unit name"
    final match = RegExp(r'^(\d+(?:\.\d+)?)\s*([a-zA-Z]+)?\s+(.+)$').firstMatch(trimmed);
    
    if (match != null) {
      return RecipeIngredient(
        quantity: double.tryParse(match.group(1) ?? '1') ?? 1.0,
        unit: match.group(2) ?? '',
        name: match.group(3) ?? trimmed,
      );
    }
    
    // If no match, just use the whole string as name
    return RecipeIngredient(
      name: trimmed,
      quantity: 1.0,
      unit: '',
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
