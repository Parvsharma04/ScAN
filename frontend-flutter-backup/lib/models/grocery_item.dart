import 'package:hive/hive.dart';

part 'grocery_item.g.dart';

@HiveType(typeId: 0)
class GroceryItem extends HiveObject {
  @HiveField(0)
  final String id;

  @HiveField(1)
  String name;

  @HiveField(2)
  String? category;

  @HiveField(3)
  double quantity;

  @HiveField(4)
  String unit; // pcs, grams, kg, liters

  @HiveField(5)
  String freshness; // fresh, cooked, frozen

  @HiveField(6)
  DateTime addedDate;

  @HiveField(7)
  String? imageUrl;

  @HiveField(8)
  String? barcode;

  @HiveField(9)
  double? confidence;

  @HiveField(10)
  bool isUsed;

  GroceryItem({
    required this.id,
    required this.name,
    this.category,
    required this.quantity,
    required this.unit,
    this.freshness = 'fresh',
    required this.addedDate,
    this.imageUrl,
    this.barcode,
    this.confidence,
    this.isUsed = false,
  });

  int get daysSinceAdded {
    return DateTime.now().difference(addedDate).inDays;
  }

  GroceryItem copyWith({
    String? id,
    String? name,
    String? category,
    double? quantity,
    String? unit,
    String? freshness,
    DateTime? addedDate,
    String? imageUrl,
    String? barcode,
    double? confidence,
    bool? isUsed,
  }) {
    return GroceryItem(
      id: id ?? this.id,
      name: name ?? this.name,
      category: category ?? this.category,
      quantity: quantity ?? this.quantity,
      unit: unit ?? this.unit,
      freshness: freshness ?? this.freshness,
      addedDate: addedDate ?? this.addedDate,
      imageUrl: imageUrl ?? this.imageUrl,
      barcode: barcode ?? this.barcode,
      confidence: confidence ?? this.confidence,
      isUsed: isUsed ?? this.isUsed,
    );
  }

  // JSON serialization
  factory GroceryItem.fromJson(Map<String, dynamic> json) {
    // Handle both string and numeric IDs
    final id = json['id']?.toString() ?? '';
    // Support both 'ingredientName' (backend) and 'name' (frontend) formats
    final name = (json['ingredientName'] ?? json['name'] ?? 'Unknown') as String;
    
    return GroceryItem(
      id: id,
      name: name,
      category: json['category'] as String? ?? _inferCategory(name),
      quantity: (json['quantity'] as num?)?.toDouble() ?? 1.0,
      unit: json['unit'] as String? ?? 'pcs',
      freshness: json['freshness'] as String? ?? 'fresh',
      addedDate: json['createdAt'] != null 
          ? DateTime.parse(json['createdAt'] as String)
          : (json['addedDate'] != null 
              ? DateTime.parse(json['addedDate'] as String)
              : DateTime.now()),
      imageUrl: json['imageUrl'] as String?,
      barcode: json['barcode'] as String?,
      confidence: (json['confidence'] as num?)?.toDouble(),
      isUsed: json['isUsed'] as bool? ?? false,
    );
  }

  static String? _inferCategory(String ingredientName) {
    final name = ingredientName.toLowerCase();
    if (name.contains('milk') || name.contains('cheese') || name.contains('butter') || 
        name.contains('yogurt') || name.contains('paneer') || name.contains('curd') ||
        name.contains('ghee') || name.contains('cream')) {
      return 'Dairy';
    } else if (name.contains('tomato') || name.contains('potato') || name.contains('onion') ||
        name.contains('carrot') || name.contains('spinach') || name.contains('cabbage') ||
        name.contains('chili') || name.contains('garlic') || name.contains('ginger') ||
        name.contains('cucumber') || name.contains('broccoli') || name.contains('capsicum')) {
      return 'Vegetables';
    } else if (name.contains('apple') || name.contains('banana') || name.contains('orange') ||
        name.contains('mango') || name.contains('grape') || name.contains('berry') ||
        name.contains('lemon') || name.contains('lime') || name.contains('fruit')) {
      return 'Fruits';
    } else if (name.contains('rice') || name.contains('wheat') || name.contains('flour') ||
        name.contains('bread') || name.contains('atta') || name.contains('dal') ||
        name.contains('lentil') || name.contains('cereal') || name.contains('grain')) {
      return 'Grains';
    } else if (name.contains('turmeric') || name.contains('cumin') || name.contains('pepper') ||
        name.contains('chili powder') || name.contains('masala') || name.contains('salt') ||
        name.contains('sugar') || name.contains('spice') || name.contains('herb')) {
      return 'Spices';
    } else if (name.contains('oil') || name.contains('vinegar') || name.contains('sauce') ||
        name.contains('ketchup') || name.contains('mayo') || name.contains('mustard')) {
      return 'Other';
    } else if (name.contains('peanut butter') || name.contains('jam') || name.contains('honey') ||
        name.contains('chocolate') || name.contains('biscuit') || name.contains('chips') ||
        name.contains('snack') || name.contains('cookie')) {
      return 'Snacks';
    } else if (name.contains('juice') || name.contains('tea') || name.contains('coffee') ||
        name.contains('drink') || name.contains('water') || name.contains('beverage')) {
      return 'Beverages';
    }
    return 'Other';
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'ingredientName': name,
      'quantity': quantity,
      'unit': unit,
      'expiryDate': null,
      'source': 'manual',
      'confidence': confidence,
      'createdAt': addedDate.toIso8601String(),
      'updatedAt': addedDate.toIso8601String(),
    };
  }
}

enum ItemCategory {
  vegetables,
  fruits,
  dairy,
  grains,
  spices,
  snacks,
  beverages,
  other;

  String get displayName {
    switch (this) {
      case ItemCategory.vegetables:
        return 'Vegetables';
      case ItemCategory.fruits:
        return 'Fruits';
      case ItemCategory.dairy:
        return 'Dairy';
      case ItemCategory.grains:
        return 'Grains';
      case ItemCategory.spices:
        return 'Spices';
      case ItemCategory.snacks:
        return 'Snacks';
      case ItemCategory.beverages:
        return 'Beverages';
      case ItemCategory.other:
        return 'Other';
    }
  }
}

enum FreshnessState {
  fresh,
  cooked,
  frozen;

  String get displayName {
    switch (this) {
      case FreshnessState.fresh:
        return 'Fresh';
      case FreshnessState.cooked:
        return 'Cooked';
      case FreshnessState.frozen:
        return 'Frozen';
    }
  }
}

enum QuantityUnit {
  pieces,
  grams,
  kilograms,
  liters,
  milliliters;

  String get displayName {
    switch (this) {
      case QuantityUnit.pieces:
        return 'pcs';
      case QuantityUnit.grams:
        return 'g';
      case QuantityUnit.kilograms:
        return 'kg';
      case QuantityUnit.liters:
        return 'L';
      case QuantityUnit.milliliters:
        return 'mL';
    }
  }
}
