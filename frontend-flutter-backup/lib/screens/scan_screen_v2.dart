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
import '../core/utils/error_handler.dart';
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

/// State enum for cleaner scan state transitions
enum ScanState {
  idle,       // Ready to scan
  scanning,   // Actively scanning camera stream
  processing, // Detected something, processing result
  success,    // Successfully detected item
  error,      // An error occurred
}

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
  bool _isCameraInitialized = false;
  late DetectionService _detectionService;
  final ImagePicker _imagePicker = ImagePicker();

  // Unified scan state
  ScanState _scanState = ScanState.idle;
  ScanMode _currentMode = ScanMode.barcode;
  String? _errorMessage;
  
  // Scanning control
  Timer? _modeSwitchTimer;
  Timer? _scanDebounceTimer;
  String? _lastScannedValue;
  DateTime? _lastScanTime;
  bool _isStreamActive = false;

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
    _stopScanning();
    _cameraController?.dispose();
    _detectionService.dispose();
    _modeSwitchTimer?.cancel();
    _scanDebounceTimer?.cancel();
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

    setState(() {
      _scanState = ScanState.scanning;
      _isStreamActive = true;
    });
    
    _cameraController!.startImageStream((CameraImage image) async {
      // Only process if we're in scanning state
      if (_scanState != ScanState.scanning || !_isStreamActive) return;

      // Throttle processing to every 400ms for better performance
      final now = DateTime.now();
      if (_lastScanTime != null &&
          now.difference(_lastScanTime!).inMilliseconds < 400) {
        return;
      }
      _lastScanTime = now;

      try {
        // Convert camera image to InputImage
        final inputImage = _convertCameraImage(image);
        if (inputImage == null) return;

        // Use hybrid scan for simultaneous barcode + OCR detection
        final result = await _detectionService.hybridScan(inputImage);

        if (result != null) {
          // Check if it's a new result (avoid duplicates)
          final resultKey = result.rawData ?? result.primaryPrediction;
          if (_lastScannedValue != resultKey) {
            _lastScannedValue = resultKey;
            _handleDetectionResult(result);
          }
          return;
        }

        // No result from hybrid scan, try AI image labeling if in AI mode
        if (_currentMode == ScanMode.ai) {
          final aiResult = await _detectionService.detectGrocery(inputImage);
          if (aiResult != null) {
            _updateAiSuggestions(aiResult);
          }
        }
      } catch (e) {
        debugPrint('Auto-scan error: $e');
        // Check for auth errors
        if (mounted && ErrorHandler.isAuthError(e.toString())) {
          _stopScanning();
          ErrorHandler.showAuthError(context, ref);
        }
      }
    });
  }
  
  /// Stops the camera image stream safely
  Future<void> _stopScanning() async {
    _isStreamActive = false;
    try {
      await _cameraController?.stopImageStream();
    } catch (e) {
      // Ignore - stream may already be stopped
    }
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
    _modeSwitchTimer?.cancel();
    _modeSwitchTimer = Timer(const Duration(seconds: 4), () {
      if (_currentMode == ScanMode.barcode && mounted) {
        setState(() {
          _currentMode = ScanMode.ai;
          _statusText = 'Scanning for text... AI is analyzing';
          _showAiChips = true;
        });
      }
    });
  }

  void _resetScanState() {
    _modeSwitchTimer?.cancel();
    setState(() {
      _scanState = ScanState.idle;
      _currentMode = ScanMode.barcode;
      _statusText = 'Point at a barcode or product label';
      _showAiChips = false;
      _aiSuggestions = [];
      _lastScannedValue = null;
      _errorMessage = null;
    });
    _startModeSwitchTimer();
  }

  /// Handles detection result from hybrid barcode/OCR scan
  void _handleDetectionResult(DetectionResult result) async {
    if (_scanState == ScanState.processing) return;

    setState(() {
      _scanState = ScanState.processing;
      _statusText = result.detectionType == 'barcode' 
          ? 'Barcode detected! Processing...'
          : 'Product found! Processing...';
    });

    // Stop image stream temporarily
    await _stopScanning();

    // Haptic feedback
    if (!kIsWeb && (await Vibration.hasVibrator() ?? false)) {
      Vibration.vibrate(duration: 50, amplitude: 128);
    }

    // Show success modal
    if (mounted) {
      try {
        await _showSuccessModal(result);
        setState(() => _scanState = ScanState.success);
      } catch (e) {
        setState(() {
          _scanState = ScanState.error;
          _errorMessage = e.toString();
        });
        if (mounted && ErrorHandler.isAuthError(e.toString())) {
          ErrorHandler.showAuthError(context, ref);
          return;
        }
        if (mounted) {
          ErrorHandler.showError(context, 'Failed to process item');
        }
      }
    }

    // Reset and restart scanning
    _resetScanState();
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
    if (_scanState == ScanState.processing) return;

    setState(() {
      _scanState = ScanState.processing;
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

    try {
      await _showSuccessModal(result);
    } catch (e) {
      if (mounted && ErrorHandler.isAuthError(e.toString())) {
        ErrorHandler.showAuthError(context, ref);
        return;
      }
      if (mounted) {
        ErrorHandler.showError(context, 'Failed to add item');
      }
    }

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
      _scanState = ScanState.processing;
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
        if (ErrorHandler.isAuthError(e.toString())) {
          ErrorHandler.showAuthError(context, ref);
          return;
        }
        ErrorHandler.showError(context, 'Failed to process image');
      }
    } finally {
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
            isProcessing: _scanState == ScanState.processing,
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
                        if (_scanState == ScanState.processing)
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
                    isEnabled: _scanState != ScanState.processing,
                  ),
                ],
              ],
            ),
          ),

          // Processing Overlay
          if (_scanState == ScanState.processing)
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
