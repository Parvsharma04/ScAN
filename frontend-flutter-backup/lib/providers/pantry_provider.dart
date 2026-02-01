import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:hive_flutter/hive_flutter.dart';
import '../models/grocery_item.dart';
import '../services/api_service.dart';
import 'auth_provider.dart';
import 'package:uuid/uuid.dart';

final pantryProvider = StateNotifierProvider<PantryNotifier, List<GroceryItem>>((ref) {
  final apiService = ref.watch(apiServiceProvider);
  return PantryNotifier(apiService);
});

class PantryNotifier extends StateNotifier<List<GroceryItem>> {
  static const String boxName = 'pantry';
  late Box<GroceryItem> _box;
  final ApiService _apiService;
  final _uuid = const Uuid();

  PantryNotifier(this._apiService) : super([]) {
    _initBox();
  }

  Future<void> _initBox() async {
    _box = await Hive.openBox<GroceryItem>(boxName);
    // Load from local storage first for offline support
    state = _box.values.where((item) => !item.isUsed).toList();
    // Then sync with backend
    await syncWithBackend();
  }

  Future<void> syncWithBackend() async {
    try {
      final items = await _apiService.getPantry();
      // Update local storage
      await _box.clear();
      for (var item in items) {
        await _box.put(item.id, item);
      }
      state = items.where((item) => !item.isUsed).toList();
    } catch (e) {
      print('Sync error: $e');
      // Continue with local data on error
    }
  }

  Future<void> addItem(GroceryItem item, {String source = 'scan'}) async {
    try {
      // Add to backend first
      await _apiService.addToPantry(
        ingredientName: item.name,
        quantity: item.quantity,
        unit: item.unit,
        expiryDate: null,
        source: source,
        confidence: item.confidence ?? 0.8,
      );
      // Then sync to get the server-created item
      await syncWithBackend();
    } catch (e) {
      // Fallback to local storage if offline
      print('Add to pantry error: $e');
      await _box.put(item.id, item);
      state = [...state, item];
      rethrow;
    }
  }

  Future<void> updateItem(String id, GroceryItem updatedItem) async {
    try {
      // Update on backend
      await _apiService.updatePantryItem(
        itemId: id,
        quantityChange: updatedItem.quantity.toInt(),
        action: 'adjust',
      );
      // Then sync
      await syncWithBackend();
    } catch (e) {
      // Fallback to local storage
      await _box.put(id, updatedItem);
      state = [
        for (final item in state)
          if (item.id == id) updatedItem else item,
      ];
      rethrow;
    }
  }

  Future<void> removeItem(String id) async {
    try {
      // Remove from backend
      await _apiService.removePantryItem(id);
      // Then sync
      await syncWithBackend();
    } catch (e) {
      // Fallback to local storage
      await _box.delete(id);
      state = state.where((item) => item.id != id).toList();
      rethrow;
    }
  }

  Future<void> markAsUsed(String id) async {
    try {
      // Mark as consumed on backend
      await _apiService.updatePantryItem(
        itemId: id,
        quantityChange: -1,
        action: 'consume',
      );
      // Then sync
      await syncWithBackend();
    } catch (e) {
      // Fallback to local storage
      final item = state.firstWhere((item) => item.id == id);
      final updatedItem = item.copyWith(isUsed: true);
      await _box.put(id, updatedItem);
      state = state.where((item) => item.id != id).toList();
      rethrow;
    }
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
