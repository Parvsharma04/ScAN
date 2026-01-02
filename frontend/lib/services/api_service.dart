import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../models/grocery_item.dart';
import '../models/recipe.dart';
import '../core/config/app_config.dart';

class ApiService {
  // Get base URL from app config
  static String get baseUrl => AppConfig.apiBaseUrl;
  
  final _storage = const FlutterSecureStorage();
  final _client = http.Client();
  
  // Auth endpoints
  Future<Map<String, dynamic>> register({
    required String email,
    required String password,
    required String name,
  }) async {
    try {
      final response = await _client.post(
        Uri.parse('$baseUrl/auth/register'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({
          'email': email,
          'password': password,
          'name': name,
        }),
      );

      if (response.statusCode == 201) {
        final data = jsonDecode(response.body);
        await _storage.write(key: 'access_token', value: data['access_token']);
        return data;
      } else {
        throw Exception(jsonDecode(response.body)['message'] ?? 'Registration failed');
      }
    } catch (e) {
      throw Exception('Registration error: $e');
    }
  }

  Future<Map<String, dynamic>> login({
    required String email,
    required String password,
  }) async {
    try {
      final response = await _client.post(
        Uri.parse('$baseUrl/auth/login'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({
          'email': email,
          'password': password,
        }),
      );

      if (response.statusCode == 200 || response.statusCode == 201) {
        final data = jsonDecode(response.body);
        await _storage.write(key: 'access_token', value: data['access_token']);
        return data;
      } else {
        throw Exception(jsonDecode(response.body)['message'] ?? 'Login failed');
      }
    } catch (e) {
      throw Exception('Login error: $e');
    }
  }

  Future<void> logout() async {
    await _storage.delete(key: 'access_token');
  }

  Future<Map<String, dynamic>> getMe() async {
    try {
      final token = await _storage.read(key: 'access_token');
      if (token == null) throw Exception('Not authenticated');

      final response = await _client.get(
        Uri.parse('$baseUrl/auth/me'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
      );

      if (response.statusCode == 200) {
        return jsonDecode(response.body);
      } else {
        throw Exception('Failed to get user info');
      }
    } catch (e) {
      throw Exception('Get user error: $e');
    }
  }

  // Scan endpoints
  Future<Map<String, dynamic>> scanBarcode(String barcode) async {
    try {
      final token = await _storage.read(key: 'access_token');
      if (token == null) throw Exception('Not authenticated');

      final response = await _client.post(
        Uri.parse('$baseUrl/scan/barcode'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: jsonEncode({'barcode': barcode}),
      );

      if (response.statusCode == 200 || response.statusCode == 201) {
        return jsonDecode(response.body);
      } else {
        throw Exception(jsonDecode(response.body)['message'] ?? 'Barcode scan failed');
      }
    } catch (e) {
      throw Exception('Barcode scan error: $e');
    }
  }

  Future<Map<String, dynamic>> scanImage(String imageBase64) async {
    try {
      final token = await _storage.read(key: 'access_token');
      if (token == null) throw Exception('Not authenticated');

      final response = await _client.post(
        Uri.parse('$baseUrl/scan/image'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: jsonEncode({'imageBase64': imageBase64}),
      );

      if (response.statusCode == 200 || response.statusCode == 201) {
        return jsonDecode(response.body);
      } else {
        throw Exception(jsonDecode(response.body)['message'] ?? 'Image scan failed');
      }
    } catch (e) {
      throw Exception('Image scan error: $e');
    }
  }

  // Pantry endpoints
  Future<Map<String, dynamic>> addToPantry({
    required String ingredientName,
    required double quantity,
    required String unit,
    String? expiryDate,
    required String source, // "scan" or "manual"
    double? confidence,
  }) async {
    try {
      final token = await _storage.read(key: 'access_token');
      if (token == null) throw Exception('Not authenticated');

      final response = await _client.post(
        Uri.parse('$baseUrl/scan/pantry/add'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: jsonEncode({
          'ingredientName': ingredientName,
          'quantity': quantity,
          'unit': unit,
          'expiryDate': expiryDate,
          'source': source,
          'confidence': confidence,
        }),
      );

      if (response.statusCode == 200 || response.statusCode == 201) {
        return jsonDecode(response.body);
      } else {
        throw Exception(jsonDecode(response.body)['message'] ?? 'Failed to add to pantry');
      }
    } catch (e) {
      throw Exception('Add to pantry error: $e');
    }
  }

  Future<List<GroceryItem>> getPantry() async {
    try {
      final token = await _storage.read(key: 'access_token');
      if (token == null) throw Exception('Not authenticated');

      final response = await _client.get(
        Uri.parse('$baseUrl/scan/pantry'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
      );

      if (response.statusCode == 200) {
        final List<dynamic> data = jsonDecode(response.body);
        return data.map((item) => GroceryItem.fromJson(item)).toList();
      } else {
        throw Exception('Failed to get pantry');
      }
    } catch (e) {
      throw Exception('Get pantry error: $e');
    }
  }

  Future<void> updatePantryItem({
    required String itemId,
    required int quantityChange,
    required String action, // 'consume' | 'adjust' | 'expire'
  }) async {
    try {
      final token = await _storage.read(key: 'access_token');
      if (token == null) throw Exception('Not authenticated');

      final response = await _client.patch(
        Uri.parse('$baseUrl/scan/pantry/$itemId'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: jsonEncode({
          'quantityChange': quantityChange,
          'action': action,
        }),
      );

      if (response.statusCode != 200) {
        throw Exception(jsonDecode(response.body)['message'] ?? 'Failed to update pantry item');
      }
    } catch (e) {
      throw Exception('Update pantry item error: $e');
    }
  }

  Future<void> removePantryItem(String itemId) async {
    try {
      final token = await _storage.read(key: 'access_token');
      if (token == null) throw Exception('Not authenticated');

      final response = await _client.delete(
        Uri.parse('$baseUrl/scan/pantry/$itemId'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
      );

      if (response.statusCode != 200) {
        throw Exception(jsonDecode(response.body)['message'] ?? 'Failed to remove pantry item');
      }
    } catch (e) {
      throw Exception('Remove pantry item error: $e');
    }
  }

  // Recipe endpoints
  Future<List<Recipe>> generateRecipes({
    String? dishType,
    String? ethnicity,
    List<String>? dietaryRestrictions,
  }) async {
    try {
      final token = await _storage.read(key: 'access_token');
      if (token == null) throw Exception('Not authenticated');

      final body = <String, dynamic>{};
      if (dishType != null) body['dishType'] = dishType;
      if (ethnicity != null) body['ethnicity'] = ethnicity;
      if (dietaryRestrictions != null) body['dietaryRestrictions'] = dietaryRestrictions;

      final response = await _client.post(
        Uri.parse('$baseUrl/recipes/generate'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: jsonEncode(body),
      );

      if (response.statusCode == 200 || response.statusCode == 201) {
        final data = jsonDecode(response.body);
        final List<dynamic> recipes = data['recipes'];
        return recipes.map((recipe) => Recipe.fromJson(recipe)).toList();
      } else {
        throw Exception(jsonDecode(response.body)['message'] ?? 'Failed to generate recipes');
      }
    } catch (e) {
      throw Exception('Generate recipes error: $e');
    }
  }

  Future<bool> isAuthenticated() async {
    final token = await _storage.read(key: 'access_token');
    return token != null;
  }

  void dispose() {
    _client.close();
  }
}
