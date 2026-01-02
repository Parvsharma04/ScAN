import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:hive_flutter/hive_flutter.dart';
import '../models/grocery_item.dart';
import 'package:uuid/uuid.dart';

final pantryProvider = StateNotifierProvider<PantryNotifier, List<GroceryItem>>((ref) {
  return PantryNotifier();
});

class PantryNotifier extends StateNotifier<List<GroceryItem>> {
  static const String boxName = 'pantry';
  late Box<GroceryItem> _box;
  final _uuid = const Uuid();

  PantryNotifier() : super([]) {
    _initBox();
  }

  Future<void> _initBox() async {
    _box = await Hive.openBox<GroceryItem>(boxName);
    state = _box.values.where((item) => !item.isUsed).toList();
  }

  Future<void> addItem(GroceryItem item) async {
    await _box.put(item.id, item);
    state = [...state, item];
  }

  Future<void> updateItem(String id, GroceryItem updatedItem) async {
    await _box.put(id, updatedItem);
    state = [
      for (final item in state)
        if (item.id == id) updatedItem else item,
    ];
  }

  Future<void> removeItem(String id) async {
    await _box.delete(id);
    state = state.where((item) => item.id != id).toList();
  }

  Future<void> markAsUsed(String id) async {
    final item = state.firstWhere((item) => item.id == id);
    final updatedItem = item.copyWith(isUsed: true);
    await _box.put(id, updatedItem);
    state = state.where((item) => item.id != id).toList();
  }

  List<GroceryItem> getItemsByCategory(String category) {
    return state.where((item) => item.category == category).toList();
  }

  List<String> get categories {
    return state.map((item) => item.category ?? 'Other').toSet().toList();
  }

  int get totalItems => state.length;

  List<GroceryItem> get runningLowItems {
    // Items added more than 5 days ago
    return state.where((item) => item.daysSinceAdded > 5).toList();
  }

  List<String> get itemNames => state.map((item) => item.name).toList();
}

// Provider for pantry insights
final pantryInsightsProvider = Provider<PantryInsights>((ref) {
  final pantry = ref.watch(pantryProvider);
  return PantryInsights(pantry);
});

class PantryInsights {
  final List<GroceryItem> items;

  PantryInsights(this.items);

  int get totalItems => items.length;

  int get runningLowCount => items.where((item) => item.daysSinceAdded > 5).length;

  int get freshItemsCount => items.where((item) => item.freshness == 'fresh').length;

  Map<String, int> get categoryDistribution {
    final distribution = <String, int>{};
    for (var item in items) {
      final category = item.category ?? 'Other';
      distribution[category] = (distribution[category] ?? 0) + 1;
    }
    return distribution;
  }
}
