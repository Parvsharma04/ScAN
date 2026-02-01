import 'dart:convert';
import 'dart:async';
import 'package:http/http.dart' as http;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../models/grocery_item.dart';
import '../models/recipe.dart';
import '../core/config/app_config.dart';

class ApiService {
  // Get base URL from app config
  static String get baseUrl => AppConfig.apiBaseUrl;
  
  // Timeout duration for API calls
  static Duration get timeout => Duration(seconds: int.tryParse(AppConfig.apiTimeout) ?? 30);
  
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
      ).timeout(timeout);

      if (response.statusCode == 201) {
        final data = jsonDecode(response.body);
        await _storage.write(key: 'access_token', value: data['access_token']);
        return data;
      } else {
        final errorBody = jsonDecode(response.body);
        throw Exception(errorBody['message'] ?? 'Registration failed');
      }
    } on TimeoutException {
      throw Exception('Connection timeout. Please check your internet connection.');
    } catch (e) {
      if (e is Exception && e.toString().contains('Exception:')) {
        rethrow;
      }
      throw Exception('Registration error: Unable to connect to server');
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
      ).timeout(timeout);

      if (response.statusCode == 200 || response.statusCode == 201) {
        final data = jsonDecode(response.body);
        await _storage.write(key: 'access_token', value: data['access_token']);
        return data;
      } else {
        final errorBody = jsonDecode(response.body);
        throw Exception(errorBody['message'] ?? 'Login failed');
      }
    } on TimeoutException {
      throw Exception('Connection timeout. Please check your internet connection.');
    } catch (e) {
      if (e is Exception && e.toString().contains('Exception:')) {
        rethrow;
      }
      throw Exception('Login error: Unable to connect to server');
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
      ).timeout(timeout);

      if (response.statusCode == 200) {
        return jsonDecode(response.body);
      } else if (response.statusCode == 401) {
        await _storage.delete(key: 'access_token');
        throw Exception('Session expired. Please login again.');
      } else {
        throw Exception('Failed to get user info');
      }
    } on TimeoutException {
      throw Exception('Connection timeout');
    } catch (e) {
      if (e is Exception && e.toString().contains('Exception:')) {
        rethrow;
      }
      throw Exception('Get user error: Unable to connect to server');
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
      ).timeout(timeout);

      if (response.statusCode == 200 || response.statusCode == 201) {
        return jsonDecode(response.body);
      } else if (response.statusCode == 401) {
        await _storage.delete(key: 'access_token');
        throw Exception('Session expired. Please login again.');
      } else {
        final errorBody = jsonDecode(response.body);
        throw Exception(errorBody['message'] ?? 'Barcode scan failed');
      }
    } on TimeoutException {
      throw Exception('Connection timeout. Please try again.');
    } catch (e) {
      if (e is Exception && e.toString().contains('Exception:')) {
        rethrow;
      }
      throw Exception('Barcode scan error: Unable to connect to server');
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
      ).timeout(Duration(seconds: 60)); // Longer timeout for image processing

      if (response.statusCode == 200 || response.statusCode == 201) {
        return jsonDecode(response.body);
      } else if (response.statusCode == 401) {
        await _storage.delete(key: 'access_token');
        throw Exception('Session expired. Please login again.');
      } else {
        final errorBody = jsonDecode(response.body);
        throw Exception(errorBody['message'] ?? 'Image scan failed');
      }
    } on TimeoutException {
      throw Exception('Image processing timeout. Please try again.');
    } catch (e) {
      if (e is Exception && e.toString().contains('Exception:')) {
        rethrow;
      }
      throw Exception('Image scan error: Unable to connect to server');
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
      ).timeout(timeout);

      if (response.statusCode == 200 || response.statusCode == 201) {
        return jsonDecode(response.body);
      } else if (response.statusCode == 401) {
        await _storage.delete(key: 'access_token');
        throw Exception('Session expired. Please login again.');
      } else {
        final errorBody = jsonDecode(response.body);
        throw Exception(errorBody['message'] ?? 'Failed to add to pantry');
      }
    } on TimeoutException {
      throw Exception('Connection timeout. Please try again.');
    } catch (e) {
      if (e is Exception && e.toString().contains('Exception:')) {
        rethrow;
      }
      throw Exception('Add to pantry error: Unable to connect to server');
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
      ).timeout(timeout);

      if (response.statusCode == 200) {
        final List<dynamic> data = jsonDecode(response.body);
        return data.map((item) => GroceryItem.fromJson(item)).toList();
      } else if (response.statusCode == 401) {
        await _storage.delete(key: 'access_token');
        throw Exception('Session expired. Please login again.');
      } else {
        throw Exception('Failed to get pantry');
      }
    } on TimeoutException {
      throw Exception('Connection timeout');
    } catch (e) {
      if (e is Exception && e.toString().contains('Exception:')) {
        rethrow;
      }
      throw Exception('Get pantry error: Unable to connect to server');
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
      ).timeout(timeout);

      if (response.statusCode == 401) {
        await _storage.delete(key: 'access_token');
        throw Exception('Session expired. Please login again.');
      } else if (response.statusCode != 200) {
        final errorBody = jsonDecode(response.body);
        throw Exception(errorBody['message'] ?? 'Failed to update pantry item');
      }
    } on TimeoutException {
      throw Exception('Connection timeout. Please try again.');
    } catch (e) {
      if (e is Exception && e.toString().contains('Exception:')) {
        rethrow;
      }
      throw Exception('Update pantry item error: Unable to connect to server');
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
      ).timeout(timeout);

      if (response.statusCode == 401) {
        await _storage.delete(key: 'access_token');
        throw Exception('Session expired. Please login again.');
      } else if (response.statusCode != 200) {
        final errorBody = jsonDecode(response.body);
        throw Exception(errorBody['message'] ?? 'Failed to remove pantry item');
      }
    } on TimeoutException {
      throw Exception('Connection timeout. Please try again.');
    } catch (e) {
      if (e is Exception && e.toString().contains('Exception:')) {
        rethrow;
      }
      throw Exception('Remove pantry item error: Unable to connect to server');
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
      ).timeout(Duration(seconds: 90)); // Longer timeout for LLM generation

      if (response.statusCode == 200 || response.statusCode == 201) {
        final data = jsonDecode(response.body);
        final List<dynamic> recipes = data['recipes'] ?? [];
        return recipes.map((recipe) => Recipe.fromJson(recipe)).toList();
      } else if (response.statusCode == 401) {
        await _storage.delete(key: 'access_token');
        throw Exception('Session expired. Please login again.');
      } else {
        final errorBody = jsonDecode(response.body);
        throw Exception(errorBody['message'] ?? 'Failed to generate recipes');
      }
    } on TimeoutException {
      throw Exception('Recipe generation timeout. Please try again.');
    } catch (e) {
      if (e is Exception && e.toString().contains('Exception:')) {
        rethrow;
      }
      throw Exception('Generate recipes error: Unable to connect to server');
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
