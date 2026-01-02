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
    return GroceryItem(
      id: json['id'] as String,
      name: json['productName'] as String,
      category: json['category'] as String?,
      quantity: (json['quantity'] as num).toDouble(),
      unit: json['unit'] as String? ?? 'pcs',
      freshness: json['freshness'] as String? ?? 'fresh',
      addedDate: json['addedAt'] != null 
          ? DateTime.parse(json['addedAt'] as String)
          : DateTime.now(),
      imageUrl: json['imageUrl'] as String?,
      barcode: json['barcode'] as String?,
      confidence: (json['confidence'] as num?)?.toDouble(),
      isUsed: json['isUsed'] as bool? ?? false,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'productName': name,
      'category': category,
      'quantity': quantity,
      'unit': unit,
      'freshness': freshness,
      'addedAt': addedDate.toIso8601String(),
      'imageUrl': imageUrl,
      'barcode': barcode,
      'confidence': confidence,
      'isUsed': isUsed,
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
