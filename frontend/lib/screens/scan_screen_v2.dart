import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:camera/camera.dart';
import 'package:image_picker/image_picker.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:vibration/vibration.dart';
import 'dart:io' show File;
import 'dart:async';
import 'package:flutter/foundation.dart' show kIsWeb;
import '../core/theme/app_theme.dart';
import '../services/detection_service.dart';
import '../services/api_service.dart';
import '../providers/auth_provider.dart';
import '../providers/pantry_provider.dart';
import '../models/detection_result.dart';
import '../models/grocery_item.dart';
import '../widgets/success_modal.dart';
import '../widgets/animated_viewfinder.dart';
import '../widgets/ai_suggestion_chips.dart';
import 'package:google_mlkit_barcode_scanning/google_mlkit_barcode_scanning.dart';
import 'package:google_mlkit_image_labeling/google_mlkit_image_labeling.dart';
import 'package:uuid/uuid.dart';

class ScanScreenV2 extends ConsumerStatefulWidget {
  const ScanScreenV2({super.key});

  @override
  ConsumerState<ScanScreenV2> createState() => _ScanScreenV2State();
}

class _ScanScreenV2State extends ConsumerState<ScanScreenV2>
    with WidgetsBindingObserver, TickerProviderStateMixin {
  CameraController? _cameraController;
  List<CameraDescription>? _cameras;
  bool _isFlashOn = false;
  bool _isProcessing = false;
  bool _isCameraInitialized = false;
  late DetectionService _detectionService;
  final ImagePicker _imagePicker = ImagePicker();

  // Auto-scan state
  ScanMode _currentMode = ScanMode.barcode;
  Timer? _modeSwwitchTimer;
  Timer? _autoScanDebounceTimer;
  String? _lastScannedBarcode;
  DateTime? _lastScanTime;
  bool _isAutoScanning = false;

  // AI suggestions
  List<String> _aiSuggestions = [];
  double _aiConfidence = 0.0;

  // Animations
  late AnimationController _scanLineController;
  late AnimationController _successController;
  late Animation<double> _scanLineAnimation;

  // Status text
  String _statusText = 'Point at a barcode to scan';
  bool _showAiChips = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);

    // Initialize animation controllers
    _scanLineController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2000),
    )..repeat();

    _successController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 600),
    );

    _scanLineAnimation = Tween<double>(begin: 0.0, end: 1.0).animate(
      CurvedAnimation(parent: _scanLineController, curve: Curves.easeInOut),
    );

    // Initialize detection service
    final apiService = ref.read(apiServiceProvider);
    _detectionService = DetectionService(apiService: apiService);

    _initializeCamera();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _cameraController?.dispose();
    _detectionService.dispose();
    _modeSwwitchTimer?.cancel();
    _autoScanDebounceTimer?.cancel();
    _scanLineController.dispose();
    _successController.dispose();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (kIsWeb) return;
    final controller = _cameraController;
    if (controller == null || !controller.value.isInitialized) {
      return;
    }

    if (state == AppLifecycleState.inactive) {
      controller.dispose();
    } else if (state == AppLifecycleState.resumed) {
      _initializeCamera();
    }
  }

  Future<void> _initializeCamera() async {
    if (!kIsWeb) {
      final status = await Permission.camera.request();
      if (!status.isGranted) {
        _showPermissionDeniedDialog();
        return;
      }
    }

    try {
      _cameras = await availableCameras();
      if (_cameras == null || _cameras!.isEmpty) {
        return;
      }

      _cameraController = CameraController(
        _cameras![0],
        ResolutionPreset.high,
        enableAudio: false,
        imageFormatGroup:
            kIsWeb ? ImageFormatGroup.jpeg : ImageFormatGroup.yuv420,
      );

      await _cameraController!.initialize();

      if (mounted) {
        setState(() {
          _isCameraInitialized = true;
        });

        // Start continuous scanning for barcodes
        if (!kIsWeb) {
          _startContinuousScanning();
        }

        // Start mode switch timer
        _startModeSwitchTimer();
      }
    } catch (e) {
      debugPrint('Error initializing camera: $e');
    }
  }

  void _startContinuousScanning() {
    if (kIsWeb || _cameraController == null) return;

    _isAutoScanning = true;
    _cameraController!.startImageStream((CameraImage image) async {
      if (!_isAutoScanning || _isProcessing) return;

      // Throttle processing to every 500ms
      final now = DateTime.now();
      if (_lastScanTime != null &&
          now.difference(_lastScanTime!).inMilliseconds < 500) {
        return;
      }
      _lastScanTime = now;

      try {
        // Convert camera image to InputImage
        final inputImage = _convertCameraImage(image);
        if (inputImage == null) return;

        // Try barcode detection
        final barcodeResult = await _detectionService.scanBarcode(inputImage);

        if (barcodeResult != null && barcodeResult.rawData != null) {
          // Barcode found! Check if it's new
          if (_lastScannedBarcode != barcodeResult.rawData) {
            _lastScannedBarcode = barcodeResult.rawData;
            _handleBarcodeDetected(barcodeResult);
          }
          return;
        }

        // No barcode, try AI detection if in AI mode
        if (_currentMode == ScanMode.ai) {
          final aiResult = await _detectionService.detectGrocery(inputImage);
          if (aiResult != null) {
            _updateAiSuggestions(aiResult);
          }
        }
      } catch (e) {
        debugPrint('Auto-scan error: $e');
      }
    });
  }

  InputImage? _convertCameraImage(CameraImage image) {
    try {
      final camera = _cameras![0];
      final rotation = InputImageRotationValue.fromRawValue(
            camera.sensorOrientation,
          ) ??
          InputImageRotation.rotation0deg;

      final format = InputImageFormatValue.fromRawValue(image.format.raw);
      if (format == null) return null;

      final plane = image.planes.first;
      return InputImage.fromBytes(
        bytes: plane.bytes,
        metadata: InputImageMetadata(
          size: Size(image.width.toDouble(), image.height.toDouble()),
          rotation: rotation,
          format: format,
          bytesPerRow: plane.bytesPerRow,
        ),
      );
    } catch (e) {
      return null;
    }
  }

  void _startModeSwitchTimer() {
    _modeSwwitchTimer?.cancel();
    _modeSwwitchTimer = Timer(const Duration(seconds: 4), () {
      if (_currentMode == ScanMode.barcode && mounted) {
        setState(() {
          _currentMode = ScanMode.ai;
          _statusText = 'No barcode found. AI is analyzing...';
          _showAiChips = true;
        });
      }
    });
  }

  void _resetScanState() {
    _modeSwwitchTimer?.cancel();
    setState(() {
      _currentMode = ScanMode.barcode;
      _statusText = 'Point at a barcode to scan';
      _showAiChips = false;
      _aiSuggestions = [];
      _lastScannedBarcode = null;
    });
    _startModeSwitchTimer();
  }

  void _handleBarcodeDetected(DetectionResult result) async {
    if (_isProcessing) return;

    setState(() {
      _isProcessing = true;
      _statusText = 'Barcode detected! Processing...';
    });

    // Stop image stream temporarily
    _isAutoScanning = false;
    await _cameraController?.stopImageStream();

    // Haptic feedback
    if (!kIsWeb && (await Vibration.hasVibrator() ?? false)) {
      Vibration.vibrate(duration: 50, amplitude: 128);
    }

    // Show success modal
    if (mounted) {
      await _showSuccessModal(result);
    }

    // Reset state
    setState(() {
      _isProcessing = false;
    });
    _resetScanState();

    // Restart scanning
    if (!kIsWeb) {
      _startContinuousScanning();
    }
  }

  void _updateAiSuggestions(DetectionResult result) {
    if (!mounted) return;

    final suggestions = <String>[result.primaryPrediction];
    for (final alt in result.alternatives.take(2)) {
      suggestions.add(alt.label);
    }

    setState(() {
      _aiSuggestions = suggestions;
      _aiConfidence = result.confidence;
      _statusText =
          'AI detected: ${result.primaryPrediction} (${(result.confidence * 100).toInt()}%)';
    });
  }

  Future<void> _handleAiSuggestionTap(String suggestion) async {
    if (_isProcessing) return;

    setState(() {
      _isProcessing = true;
    });

    // Haptic feedback
    if (!kIsWeb && (await Vibration.hasVibrator() ?? false)) {
      Vibration.vibrate(duration: 30, amplitude: 80);
    }

    final result = DetectionResult(
      primaryPrediction: suggestion,
      confidence: _aiConfidence,
      detectionType: 'ai',
      alternatives: [],
    );

    await _showSuccessModal(result);

    setState(() {
      _isProcessing = false;
    });
    _resetScanState();
  }

  Future<void> _toggleFlash() async {
    if (_cameraController == null || kIsWeb) return;

    try {
      await _cameraController!.setFlashMode(
        _isFlashOn ? FlashMode.off : FlashMode.torch,
      );
      setState(() {
        _isFlashOn = !_isFlashOn;
      });

      if (!kIsWeb && (await Vibration.hasVibrator() ?? false)) {
        Vibration.vibrate(duration: 15, amplitude: 40);
      }
    } catch (e) {
      debugPrint('Error toggling flash: $e');
    }
  }

  Future<void> _pickFromGallery() async {
    final XFile? image = await _imagePicker.pickImage(
      source: ImageSource.gallery,
    );

    if (image == null) return;

    setState(() {
      _isProcessing = true;
      _statusText = 'Analyzing image...';
    });

    try {
      DetectionResult? result;
      if (kIsWeb) {
        result = DetectionResult(
          primaryPrediction: 'Apple (Gallery)',
          confidence: 0.85,
          detectionType: 'image',
          alternatives: [],
        );
      } else {
        final inputImage = InputImage.fromFilePath(image.path);
        result = await _detectionService.detectItem(inputImage);
      }

      if (mounted && result != null) {
        await _showSuccessModal(result, imagePath: image.path);
      }
    } catch (e) {
      debugPrint('Error processing gallery image: $e');
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Failed to process image')),
        );
      }
    } finally {
      setState(() {
        _isProcessing = false;
      });
      _resetScanState();
    }
  }

  Future<void> _showSuccessModal(DetectionResult result,
      {String? imagePath}) async {
    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      isDismissible: false,
      enableDrag: false,
      builder: (context) => SuccessModal(
        result: result,
        imagePath: imagePath,
        onAddToPantry: (quantity) async {
          await _addToPantry(result, quantity);
          if (mounted) Navigator.pop(context);
        },
        onScanAnother: () {
          Navigator.pop(context);
        },
      ),
    );
  }

  Future<void> _addToPantry(DetectionResult result, int quantity) async {
    try {
      final pantryNotifier = ref.read(pantryProvider.notifier);
      final item = GroceryItem(
        id: const Uuid().v4(),
        name: result.primaryPrediction,
        quantity: quantity.toDouble(),
        unit: 'pcs',
        category: _getCategoryFromResult(result),
        addedDate: DateTime.now(),
      );

      await pantryNotifier.addItem(item);

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Row(
              children: [
                const Icon(Icons.check_circle, color: Colors.white),
                const SizedBox(width: 8),
                Text('${result.primaryPrediction} added to pantry!'),
              ],
            ),
            backgroundColor: AppColors.success,
            behavior: SnackBarBehavior.floating,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(AppRadius.md),
            ),
          ),
        );
      }
    } catch (e) {
      debugPrint('Error adding to pantry: $e');
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Failed to add item: $e'),
            backgroundColor: AppColors.error,
          ),
        );
      }
    }
  }

  String _getCategoryFromResult(DetectionResult result) {
    final name = result.primaryPrediction.toLowerCase();
    if (name.contains('apple') ||
        name.contains('banana') ||
        name.contains('orange') ||
        name.contains('fruit')) {
      return 'Fruits';
    } else if (name.contains('tomato') ||
        name.contains('potato') ||
        name.contains('onion') ||
        name.contains('vegetable')) {
      return 'Vegetables';
    } else if (name.contains('milk') ||
        name.contains('cheese') ||
        name.contains('yogurt')) {
      return 'Dairy';
    } else if (name.contains('bread') || name.contains('grain')) {
      return 'Grains';
    }
    return 'Other';
  }

  void _showPermissionDeniedDialog() {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadius.lg),
        ),
        title: Row(
          children: [
            Icon(Icons.camera_alt_rounded, color: AppColors.primary),
            const SizedBox(width: 12),
            const Text('Camera Access'),
          ],
        ),
        content: const Text(
          'ScAN needs camera access to scan your groceries. Please enable camera permission in settings.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(context);
              openAppSettings();
            },
            child: const Text('Open Settings'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (!_isCameraInitialized ||
        _cameraController == null ||
        !_cameraController!.value.isInitialized) {
      return Scaffold(
        backgroundColor: Colors.black,
        body: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const CircularProgressIndicator(
                color: AppColors.primary,
              ),
              const SizedBox(height: 24),
              Text(
                'Initializing camera...',
                style: AppTypography.bodyMedium.copyWith(color: Colors.white70),
              ),
            ],
          ),
        ),
      );
    }

    return Scaffold(
      backgroundColor: Colors.black,
      body: Stack(
        fit: StackFit.expand,
        children: [
          // Camera Preview
          CameraPreview(_cameraController!),

          // Animated Viewfinder Overlay
          AnimatedViewfinder(
            mode: _currentMode,
            scanLineAnimation: _scanLineAnimation,
            isProcessing: _isProcessing,
          ),

          // Top Controls (Pills)
          Positioned(
            top: 0,
            left: 0,
            right: 0,
            child: SafeArea(
              child: Padding(
                padding: const EdgeInsets.all(AppSpacing.md),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.end,
                  children: [
                    _buildPillButton(
                      icon:
                          _isFlashOn ? Icons.flash_on : Icons.flash_off_rounded,
                      onTap: _toggleFlash,
                      isActive: _isFlashOn,
                    ),
                    const SizedBox(width: 12),
                    _buildPillButton(
                      icon: Icons.photo_library_rounded,
                      onTap: _pickFromGallery,
                    ),
                  ],
                ),
              ),
            ),
          ),

          // Status Text & AI Chips
          Positioned(
            bottom: 120,
            left: 0,
            right: 0,
            child: Column(
              children: [
                // Status text with animation
                AnimatedSwitcher(
                  duration: const Duration(milliseconds: 300),
                  child: Container(
                    key: ValueKey(_statusText),
                    padding: const EdgeInsets.symmetric(
                      horizontal: AppSpacing.lg,
                      vertical: AppSpacing.sm,
                    ),
                    decoration: BoxDecoration(
                      color: Colors.black.withOpacity(0.6),
                      borderRadius: BorderRadius.circular(AppRadius.xl),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        if (_isProcessing)
                          const SizedBox(
                            width: 16,
                            height: 16,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: AppColors.primary,
                            ),
                          )
                        else
                          Icon(
                            _currentMode == ScanMode.barcode
                                ? Icons.qr_code_scanner_rounded
                                : Icons.auto_awesome,
                            color: AppColors.primary,
                            size: 18,
                          ),
                        const SizedBox(width: 10),
                        Text(
                          _statusText,
                          style: AppTypography.bodySmall.copyWith(
                            color: Colors.white,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),

                // AI Suggestion Chips
                if (_showAiChips && _aiSuggestions.isNotEmpty) ...[
                  const SizedBox(height: 16),
                  AiSuggestionChips(
                    suggestions: _aiSuggestions,
                    onSuggestionTap: _handleAiSuggestionTap,
                    isEnabled: !_isProcessing,
                  ),
                ],
              ],
            ),
          ),

          // Processing Overlay
          if (_isProcessing)
            Container(
              color: Colors.black.withOpacity(0.5),
              child: Center(
                child: Container(
                  padding: const EdgeInsets.all(AppSpacing.xl),
                  decoration: BoxDecoration(
                    color: AppColors.surface,
                    borderRadius: BorderRadius.circular(AppRadius.lg),
                    boxShadow: [AppShadows.lg],
                  ),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const SizedBox(
                        width: 48,
                        height: 48,
                        child: CircularProgressIndicator(
                          color: AppColors.primary,
                          strokeWidth: 3,
                        ),
                      ),
                      const SizedBox(height: 16),
                      Text(
                        'Processing...',
                        style: AppTypography.h4,
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'Identifying your item',
                        style: AppTypography.bodySmall.copyWith(
                          color: AppColors.textSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildPillButton({
    required IconData icon,
    required VoidCallback onTap,
    bool isActive = false,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: isActive
              ? AppColors.primary.withOpacity(0.9)
              : Colors.black.withOpacity(0.5),
          borderRadius: BorderRadius.circular(AppRadius.lg),
          border: Border.all(
            color: isActive
                ? AppColors.primary
                : Colors.white.withOpacity(0.2),
            width: 1.5,
          ),
        ),
        child: Icon(
          icon,
          color: Colors.white,
          size: 22,
        ),
      ),
    );
  }
}
