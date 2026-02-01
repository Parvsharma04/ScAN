import 'package:flutter/foundation.dart';
import 'package:camera/camera.dart';
import 'package:google_mlkit_barcode_scanning/google_mlkit_barcode_scanning.dart';
import 'package:google_mlkit_text_recognition/google_mlkit_text_recognition.dart';
import 'package:google_mlkit_image_labeling/google_mlkit_image_labeling.dart';
import '../models/detection_result.dart';
import 'api_service.dart';

class DetectionService {
  final BarcodeScanner? _barcodeScanner = kIsWeb ? null : BarcodeScanner();
  final TextRecognizer? _textRecognizer = kIsWeb ? null : TextRecognizer();
  final ImageLabeler? _imageLabeler = kIsWeb ? null : ImageLabeler(
    options: ImageLabelerOptions(confidenceThreshold: 0.5),
  );
  
  // Optional API service for backend barcode lookups
  final ApiService? _apiService;
  
  DetectionService({ApiService? apiService}) : _apiService = apiService;

  // Barcode scanning
  Future<DetectionResult?> scanBarcode(InputImage image) async {
    if (kIsWeb) {
      print('Barcode scanning is not supported on Web. Returning mock result.');
      return DetectionResult(
        primaryPrediction: 'Mock Product (Web)',
        confidence: 0.9,
        detectionType: 'barcode',
        rawData: 'WEB_MOCK_BARCODE',
        alternatives: [],
      );
    }

    try {
      final barcodes = await _barcodeScanner!.processImage(image);
      
      if (barcodes.isEmpty) return null;

      final barcode = barcodes.first;
      final barcodeValue = barcode.displayValue ?? barcode.rawValue ?? '';
      
      if (barcodeValue.isEmpty) return null;

      // Try to identify product from barcode
      final productName = await _identifyProductFromBarcode(barcodeValue);

      return DetectionResult(
        primaryPrediction: productName,
        confidence: 0.95, // Barcode detection is usually high confidence
        detectionType: 'barcode',
        rawData: barcodeValue,
        alternatives: [],
      );
    } catch (e) {
      print('Barcode scanning error: $e');
      return null;
    }
  }

  // Text recognition (OCR)
  Future<DetectionResult?> recognizeText(InputImage image) async {
    if (kIsWeb) {
      print('Text recognition is not supported on Web.');
      return null;
    }

    try {
      final recognizedText = await _textRecognizer!.processImage(image);
      
      if (recognizedText.text.isEmpty) return null;

      // Extract product names from recognized text
      final productName = _extractProductFromText(recognizedText.text);
      
      if (productName.isEmpty) return null;

      return DetectionResult(
        primaryPrediction: productName,
        confidence: 0.75,
        detectionType: 'text',
        rawData: recognizedText.text,
        alternatives: [],
      );
    } catch (e) {
      print('Text recognition error: $e');
      return null;
    }
  }

  // Image labeling (grocery detection)
  Future<DetectionResult?> detectGrocery(InputImage image) async {
    if (kIsWeb) {
      print('Image labeling is not supported on Web. Returning mock result.');
      return DetectionResult(
        primaryPrediction: 'Apple (Mock Web)',
        confidence: 0.85,
        detectionType: 'image',
        alternatives: [
          Alternative(label: 'Fruit', confidence: 0.95),
          Alternative(label: 'Red Apple', confidence: 0.8),
        ],
      );
    }

    try {
      final labels = await _imageLabeler!.processImage(image);
      
      if (labels.isEmpty) return null;

      // Filter for food/grocery-related labels
      final groceryLabels = labels.where((label) => 
        _isGroceryRelated(label.label)
      ).toList();

      if (groceryLabels.isEmpty) return null;

      final primary = groceryLabels.first;
      final alternatives = groceryLabels.skip(1).take(3).map((label) => 
        Alternative(label: label.label, confidence: label.confidence)
      ).toList();

      return DetectionResult(
        primaryPrediction: primary.label,
        confidence: primary.confidence,
        detectionType: 'image',
        alternatives: alternatives,
      );
    } catch (e) {
      print('Image labeling error: $e');
      return null;
    }
  }

  // Comprehensive detection (tries all methods)
  Future<DetectionResult?> detectItem(InputImage image) async {
    // Try barcode first (most accurate)
    final barcodeResult = await scanBarcode(image);
    if (barcodeResult != null && !kIsWeb) return barcodeResult;

    // Try image labeling
    final imageResult = await detectGrocery(image);
    if (imageResult != null && (kIsWeb || imageResult.confidence > 0.6)) {
      return imageResult;
    }

    // Try text recognition as fallback
    final textResult = await recognizeText(image);
    if (textResult != null) return textResult;

    return imageResult; // Return image result even if low confidence
  }

  /// Hybrid scan that runs barcode and OCR detection in parallel.
  /// Returns barcode result if found (higher priority), otherwise falls back to OCR.
  /// This is optimized for live camera scanning where speed matters.
  Future<DetectionResult?> hybridScan(InputImage image) async {
    if (kIsWeb) {
      return DetectionResult(
        primaryPrediction: 'Mock Product (Web)',
        confidence: 0.9,
        detectionType: 'barcode',
        rawData: 'WEB_MOCK_BARCODE',
        alternatives: [],
      );
    }

    try {
      // Run barcode and OCR detection in parallel for better performance
      final results = await Future.wait([
        scanBarcode(image),
        recognizeText(image),
      ], eagerError: false);

      final barcodeResult = results[0];
      final ocrResult = results[1];

      // Priority 1: Barcode result (most accurate)
      if (barcodeResult != null && barcodeResult.rawData != null && barcodeResult.rawData!.isNotEmpty) {
        return barcodeResult;
      }

      // Priority 2: OCR result if we got a product name
      if (ocrResult != null && ocrResult.primaryPrediction.isNotEmpty && 
          ocrResult.primaryPrediction != 'Unknown Item') {
        return ocrResult;
      }

      // No valid result from either method
      return null;
    } catch (e) {
      print('Hybrid scan error: $e');
      return null;
    }
  }

  // Helper: Check if label is grocery-related
  bool _isGroceryRelated(String label) {
    final groceryKeywords = [
      'vegetable', 'fruit', 'food', 'produce', 'tomato', 'potato', 'onion',
      'carrot', 'apple', 'banana', 'orange', 'cucumber', 'pepper', 'lettuce',
      'broccoli', 'cauliflower', 'spinach', 'cabbage', 'grape', 'mango',
      'berry', 'lemon', 'lime', 'garlic', 'ginger', 'chili', 'corn',
      'pumpkin', 'eggplant', 'zucchini', 'squash', 'mushroom', 'bean',
      'pea', 'dairy', 'milk', 'cheese', 'yogurt', 'bread', 'rice', 'grain',
      'spice', 'herb', 'bottle', 'package', 'can', 'butter', 'peanut',
      'almond', 'cashew', 'nut', 'spread', 'jam', 'sauce', 'oil', 'ghee',
      'cream', 'paneer', 'curd', 'egg', 'meat', 'chicken', 'fish',
      'snack', 'chips', 'biscuit', 'cookie', 'cereal', 'oats'
    ];

    final lowerLabel = label.toLowerCase();
    return groceryKeywords.any((keyword) => lowerLabel.contains(keyword));
  }

  // Helper: Identify product from barcode using backend API
  Future<String> _identifyProductFromBarcode(String barcode) async {
    // Try to call backend API if available
    if (_apiService != null) {
      try {
        final result = await _apiService!.scanBarcode(barcode);
        final productName = result['productName'] ?? result['normalized'] ?? result['detectedItem'];
        if (productName != null && productName.toString().isNotEmpty) {
          return productName.toString();
        }
      } catch (e) {
        print('Backend barcode lookup failed: $e');
        // Fall through to local fallback
      }
    }
    
    // Fallback: return a generic name with barcode prefix
    return 'Product (${barcode.substring(0, barcode.length > 8 ? 8 : barcode.length)}...)';
  }

  // Helper: Extract product name from OCR text
  String _extractProductFromText(String text) {
    final lines = text.split('\n');
    
    // Common product types with compound names
    final compoundProducts = [
      'peanut butter', 'almond butter', 'cashew butter',
      'olive oil', 'coconut oil', 'mustard oil', 'vegetable oil',
      'soy sauce', 'hot sauce', 'tomato sauce', 'chili sauce',
      'green chili', 'red chili', 'bell pepper',
      'chia seeds', 'flax seeds', 'sunflower seeds',
      'brown rice', 'basmati rice', 'white rice',
      'wheat flour', 'rice flour', 'gram flour',
      'dark chocolate', 'milk chocolate', 'white chocolate',
      'green tea', 'black tea', 'herbal tea',
      'instant coffee', 'ground coffee',
      'orange juice', 'apple juice', 'mango juice',
    ];
    
    // Check for compound products first (case insensitive)
    final fullText = text.toLowerCase();
    for (var product in compoundProducts) {
      if (fullText.contains(product)) {
        // Capitalize first letter of each word
        return product.split(' ').map((word) => 
          word.substring(0, 1).toUpperCase() + word.substring(1)
        ).join(' ');
      }
    }
    
    for (var line in lines) {
      final cleanLine = line.trim().toLowerCase();
      
      // Common Indian groceries
      final indianGroceries = [
        'potato', 'aloo', 'tomato', 'tamatar', 'onion', 'pyaz',
        'rice', 'chawal', 'dal', 'lentil', 'wheat', 'gehun',
        'milk', 'doodh', 'paneer', 'curd', 'dahi', 'ghee',
        'atta', 'flour', 'sugar', 'chini', 'salt', 'namak',
        'butter', 'peanut', 'almond', 'cashew', 'honey',
      ];
      
      for (var item in indianGroceries) {
        if (cleanLine.contains(item)) {
          return item.substring(0, 1).toUpperCase() + item.substring(1);
        }
      }
    }
    
    // Return first reasonable line as fallback
    try {
      return _cleanProductName(
        lines.firstWhere(
          (line) => line.trim().length > 2 && !RegExp(r'^\d+$').hasMatch(line.trim()),
          orElse: () => 'Unknown Item',
        )
      );
    } catch (e) {
      return 'Unknown Item';
    }
  }

  String _cleanProductName(String input) {
    // Remove numbers and common units (1kg, 500g, etc.)
    return input
        .replaceFirst(RegExp(r'\d+\s*(kg|g|ml|l|pcs|pc|units|unit|pack|packet|gm|grams|kilogram|liter|ml)\b', caseSensitive: false), '')
        .replaceAll(RegExp(r'[^a-zA-Z0-9\s]'), ' ') // Remove special chars
        .replaceAll(RegExp(r'\s+'), ' ') // Normalize spaces
        .trim()
        .split(' ')
        .map((word) => word.isNotEmpty ? word[0].toUpperCase() + word.substring(1).toLowerCase() : '')
        .join(' ');
  }

  // Clean up resources
  void dispose() {
    _barcodeScanner?.close();
    _textRecognizer?.close();
    _imageLabeler?.close();
  }
}
