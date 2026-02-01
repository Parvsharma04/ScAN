import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:camera/camera.dart';
import 'package:image_picker/image_picker.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:vibration/vibration.dart';
import 'dart:io' show File;
import 'package:flutter/foundation.dart' show kIsWeb;
import '../core/theme/app_theme.dart';
import '../widgets/detection_bottom_sheet.dart';
import '../services/detection_service.dart';
import '../services/api_service.dart';
import '../providers/auth_provider.dart';
import '../models/detection_result.dart';
import 'package:google_mlkit_image_labeling/google_mlkit_image_labeling.dart';

class ScanScreen extends ConsumerStatefulWidget {
  const ScanScreen({super.key});

  @override
  ConsumerState<ScanScreen> createState() => _ScanScreenState();
}

class _ScanScreenState extends ConsumerState<ScanScreen> with WidgetsBindingObserver {
  CameraController? _cameraController;
  List<CameraDescription>? _cameras;
  bool _isFlashOn = false;
  bool _isProcessing = false;
  late DetectionService _detectionService;
  final ImagePicker _imagePicker = ImagePicker();

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    // Initialize detection service with API service for backend barcode lookups
    final apiService = ref.read(apiServiceProvider);
    _detectionService = DetectionService(apiService: apiService);
    _initializeCamera();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _cameraController?.dispose();
    _detectionService.dispose();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (kIsWeb) return; // Lifecycle doesn't behave the same on web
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
        imageFormatGroup: kIsWeb ? ImageFormatGroup.jpeg : ImageFormatGroup.jpeg,
      );

      await _cameraController!.initialize();
      
      if (mounted) {
        setState(() {});
      }
    } catch (e) {
      print('Error initializing camera: $e');
    }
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
    } catch (e) {
      print('Error toggling flash: $e');
    }
  }

  Future<void> _captureAndDetect() async {
    if (_cameraController == null || !_cameraController!.value.isInitialized) {
      return;
    }

    if (_isProcessing) return;

    setState(() {
      _isProcessing = true;
    });

    try {
      // Subtle haptic feedback
      if (!kIsWeb && (await Vibration.hasVibrator() ?? false)) {
        Vibration.vibrate(duration: 20, amplitude: 50);
      }

      final image = await _cameraController!.takePicture();
      
      DetectionResult? result;
      if (kIsWeb) {
        // On Web, we bypass InputImage creation and use dummy
        // We pass a dummy InputImage because DetectionService expects one, 
        // but it will ignore it due to kIsWeb check inside DetectionService.
        // Since we can't easily create a dummy without a real path, 
        // we'll pass any path or handle it.
        result = await _detectionService.detectItem(InputImage.fromFilePath('web_mock'));
      } else {
        final inputImage = InputImage.fromFilePath(image.path);
        result = await _detectionService.detectItem(inputImage);
      }

      if (mounted && result != null) {
        await _showDetectionResult(result, image.path);
      }
    } catch (e) {
      print('Error capturing and detecting: $e');
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Failed to detect item. Please try again.')),
        );
      }
    } finally {
      setState(() {
        _isProcessing = false;
      });
    }
  }

  Future<void> _pickFromGallery() async {
    final XFile? image = await _imagePicker.pickImage(
      source: ImageSource.gallery,
    );

    if (image == null) return;

    setState(() {
      _isProcessing = true;
    });

    try {
      DetectionResult? result;
      if (kIsWeb) {
        result = await _detectionService.detectItem(InputImage.fromFilePath('web_mock'));
      } else {
        final inputImage = InputImage.fromFilePath(image.path);
        result = await _detectionService.detectItem(inputImage);
      }

      if (mounted && result != null) {
        await _showDetectionResult(result, image.path);
      }
    } catch (e) {
      print('Error processing gallery image: $e');
    } finally {
      setState(() {
        _isProcessing = false;
      });
    }
  }

  Future<void> _showDetectionResult(DetectionResult result, String imagePath) async {
    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) => DetectionBottomSheet(
        result: result,
        imagePath: imagePath,
      ),
    );
  }

  void _showPermissionDeniedDialog() {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Camera Permission Required'),
        content: const Text(
          'This app needs camera access to scan groceries. Please grant camera permission in settings.',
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
    if (_cameraController == null || !_cameraController!.value.isInitialized) {
      return const Scaffold(
        body: Center(
          child: CircularProgressIndicator(),
        ),
      );
    }

    return Scaffold(
      body: Stack(
        fit: StackFit.expand,
        children: [
          // Camera Preview
          CameraPreview(_cameraController!),

          // Overlay with reticle
          _buildOverlay(),

          // Web Warning Overlay
          if (kIsWeb)
            Positioned(
              top: 100,
              left: 20,
              right: 20,
              child: Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: AppSpacing.md,
                  vertical: AppSpacing.sm,
                ),
                decoration: BoxDecoration(
                  color: Colors.amber.withOpacity(0.9),
                  borderRadius: BorderRadius.circular(AppRadius.md),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.warning_amber_rounded, color: Colors.black87),
                    const SizedBox(width: AppSpacing.md),
                    Expanded(
                      child: Text(
                        'Scanning is limited on Web. Mock data will be used. For full features, use the mobile app.',
                        style: AppTypography.bodySmall.copyWith(
                          color: Colors.black87,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),

          // Top controls
          Positioned(
            top: 0,
            left: 0,
            right: 0,
            child: SafeArea(
              child: Padding(
                padding: const EdgeInsets.all(AppSpacing.md),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    _buildControlButton(
                      icon: Icons.arrow_back_ios_new_rounded,
                      onTap: () {
                        Navigator.pop(context);
                      },
                    ),
                    if (!kIsWeb)
                      _buildControlButton(
                        icon: _isFlashOn ? Icons.flash_on_rounded : Icons.flash_off_rounded,
                        onTap: _toggleFlash,
                      ),
                  ],
                ),
              ),
            ),
          ),

          // Bottom controls
          Positioned(
            bottom: 0,
            left: 0,
            right: 0,
            child: Container(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [
                    Colors.transparent,
                    Colors.black.withOpacity(0.7),
                  ],
                ),
              ),
              child: SafeArea(
                child: Padding(
                  padding: const EdgeInsets.all(AppSpacing.xl),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        'Point camera at item',
                        style: AppTypography.h4.copyWith(
                          color: Colors.white,
                        ),
                      ),
                      const SizedBox(height: AppSpacing.lg),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                        children: [
                          _buildBottomButton(
                            icon: Icons.photo_library_rounded,
                            label: 'Gallery',
                            onTap: _pickFromGallery,
                          ),
                          _buildCaptureButton(),
                          _buildBottomButton(
                            icon: Icons.info_outline_rounded,
                            label: 'Help',
                            onTap: () {
                              _showHelpDialog();
                            },
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),

          // Processing overlay
          if (_isProcessing)
            AnimatedOpacity(
              opacity: _isProcessing ? 1.0 : 0.0,
              duration: const Duration(milliseconds: 200),
              child: Container(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [
                      Colors.black.withOpacity(0.7),
                      Colors.black.withOpacity(0.5),
                    ],
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                  ),
                ),
                child: Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        padding: const EdgeInsets.all(AppSpacing.lg),
                        decoration: BoxDecoration(
                          color: Colors.white.withOpacity(0.1),
                          shape: BoxShape.circle,
                        ),
                        child: const SizedBox(
                          width: 40,
                          height: 40,
                          child: CircularProgressIndicator(
                            strokeWidth: 3,
                            valueColor: AlwaysStoppedAnimation<Color>(AppColors.primary),
                          ),
                        ),
                      ),
                      const SizedBox(height: AppSpacing.lg),
                      Text(
                        'Detecting...',
                        style: AppTypography.h4.copyWith(
                          color: Colors.white,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      const SizedBox(height: AppSpacing.sm),
                      Text(
                        'Analyzing your item',
                        style: AppTypography.bodySmall.copyWith(
                          color: Colors.white.withOpacity(0.7),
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

  void _showHelpDialog() {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Scanning Tips'),
        content: const Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('• Keep the item centered in the frame.'),
            Text('• Ensure there is good lighting.'),
            Text('• Hold the camera steady for a second.'),
            Text('• Barcodes work best if they are flat.'),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Got it'),
          ),
        ],
      ),
    );
  }

  Widget _buildOverlay() {
    return CustomPaint(
      painter: ScanReticlePainter(),
    );
  }

  Widget _buildControlButton({
    required IconData icon,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: () async {
        // Subtle haptic feedback
        if (!kIsWeb && (await Vibration.hasVibrator() ?? false)) {
          Vibration.vibrate(duration: 15, amplitude: 40);
        }
        onTap();
      },
      child: Container(
        padding: const EdgeInsets.all(AppSpacing.sm + 2),
        decoration: BoxDecoration(
          color: Colors.black.withOpacity(0.35),
          borderRadius: BorderRadius.circular(AppRadius.lg),
          border: Border.all(
            color: Colors.white.withOpacity(0.15),
            width: 1,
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

  Widget _buildBottomButton({
    required IconData icon,
    required String label,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: () async {
        if (!kIsWeb && (await Vibration.hasVibrator() ?? false)) {
          Vibration.vibrate(duration: 15, amplitude: 40);
        }
        onTap();
      },
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            padding: const EdgeInsets.all(AppSpacing.md),
            decoration: BoxDecoration(
              color: Colors.white.withOpacity(0.15),
              shape: BoxShape.circle,
              border: Border.all(
                color: Colors.white.withOpacity(0.25),
                width: 1.5,
              ),
            ),
            child: Icon(
              icon,
              color: Colors.white,
              size: 26,
            ),
          ),
          const SizedBox(height: AppSpacing.sm),
          Text(
            label,
            style: AppTypography.labelSmall.copyWith(
              color: Colors.white,
              fontWeight: FontWeight.w500,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCaptureButton() {
    return GestureDetector(
      onTap: _captureAndDetect,
      child: Container(
        width: 76,
        height: 76,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          border: Border.all(
            color: Colors.white,
            width: 4,
          ),
          boxShadow: [
            BoxShadow(
              color: AppColors.primary.withOpacity(0.4),
              blurRadius: 20,
              spreadRadius: 2,
            ),
          ],
        ),
        child: Container(
          margin: const EdgeInsets.all(5),
          decoration: BoxDecoration(
            gradient: LinearGradient(
              colors: [
                Colors.white,
                Colors.white.withOpacity(0.9),
              ],
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
            ),
            shape: BoxShape.circle,
          ),
          child: Center(
            child: Container(
              width: 30,
              height: 30,
              decoration: BoxDecoration(
                color: AppColors.primary.withOpacity(0.15),
                shape: BoxShape.circle,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class ScanReticlePainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = AppColors.primary
      ..strokeWidth = 4
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round;

    final rect = Rect.fromCenter(
      center: Offset(size.width / 2, size.height / 2),
      width: size.width * 0.72,
      height: size.width * 0.72,
    );

    final cornerLength = 35.0;
    final cornerRadius = 8.0;

    // Draw rounded corners with glow effect
    final glowPaint = Paint()
      ..color = AppColors.primary.withOpacity(0.3)
      ..strokeWidth = 8
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round
      ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 4);

    // Draw glow corners first
    _drawCorners(canvas, rect, cornerLength, cornerRadius, glowPaint);
    
    // Draw solid corners on top
    _drawCorners(canvas, rect, cornerLength, cornerRadius, paint);
  }

  void _drawCorners(Canvas canvas, Rect rect, double cornerLength, double cornerRadius, Paint paint) {
    // Top-left corner
    canvas.drawLine(
      rect.topLeft + Offset(cornerRadius, 0), 
      rect.topLeft + Offset(cornerLength, 0), 
      paint
    );
    canvas.drawLine(
      rect.topLeft + Offset(0, cornerRadius), 
      rect.topLeft + Offset(0, cornerLength), 
      paint
    );

    // Top-right corner
    canvas.drawLine(
      rect.topRight + Offset(-cornerRadius, 0), 
      rect.topRight + Offset(-cornerLength, 0), 
      paint
    );
    canvas.drawLine(
      rect.topRight + Offset(0, cornerRadius), 
      rect.topRight + Offset(0, cornerLength), 
      paint
    );

    // Bottom-left corner
    canvas.drawLine(
      rect.bottomLeft + Offset(cornerRadius, 0), 
      rect.bottomLeft + Offset(cornerLength, 0), 
      paint
    );
    canvas.drawLine(
      rect.bottomLeft + Offset(0, -cornerRadius), 
      rect.bottomLeft + Offset(0, -cornerLength), 
      paint
    );

    // Bottom-right corner
    canvas.drawLine(
      rect.bottomRight + Offset(-cornerRadius, 0), 
      rect.bottomRight + Offset(-cornerLength, 0), 
      paint
    );
    canvas.drawLine(
      rect.bottomRight + Offset(0, -cornerRadius), 
      rect.bottomRight + Offset(0, -cornerLength), 
      paint
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
