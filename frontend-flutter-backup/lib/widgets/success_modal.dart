import 'package:flutter/material.dart';
import 'package:vibration/vibration.dart';
import 'package:flutter/foundation.dart' show kIsWeb;
import '../core/theme/app_theme.dart';
import '../models/detection_result.dart';

class SuccessModal extends StatefulWidget {
  final DetectionResult result;
  final String? imagePath;
  final Function(int quantity) onAddToPantry;
  final VoidCallback onScanAnother;

  const SuccessModal({
    super.key,
    required this.result,
    this.imagePath,
    required this.onAddToPantry,
    required this.onScanAnother,
  });

  @override
  State<SuccessModal> createState() => _SuccessModalState();
}

class _SuccessModalState extends State<SuccessModal>
    with TickerProviderStateMixin {
  late AnimationController _checkController;
  late AnimationController _contentController;
  late Animation<double> _checkScale;
  late Animation<double> _checkOpacity;
  late Animation<double> _contentSlide;
  late Animation<double> _contentOpacity;

  int _selectedQuantity = 1;
  bool _isAddingToPantry = false;

  @override
  void initState() {
    super.initState();

    // Check animation
    _checkController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 600),
    );

    _checkScale = Tween<double>(begin: 0.0, end: 1.0).animate(
      CurvedAnimation(
        parent: _checkController,
        curve: const Interval(0.0, 0.6, curve: Curves.elasticOut),
      ),
    );

    _checkOpacity = Tween<double>(begin: 0.0, end: 1.0).animate(
      CurvedAnimation(
        parent: _checkController,
        curve: const Interval(0.0, 0.3, curve: Curves.easeOut),
      ),
    );

    // Content animation
    _contentController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 400),
    );

    _contentSlide = Tween<double>(begin: 30.0, end: 0.0).animate(
      CurvedAnimation(parent: _contentController, curve: Curves.easeOutCubic),
    );

    _contentOpacity = Tween<double>(begin: 0.0, end: 1.0).animate(
      CurvedAnimation(parent: _contentController, curve: Curves.easeOut),
    );

    // Start animations
    _playSuccessAnimation();
  }

  Future<void> _playSuccessAnimation() async {
    // Haptic feedback
    if (!kIsWeb && (await Vibration.hasVibrator() ?? false)) {
      Vibration.vibrate(pattern: [0, 50, 100, 50], intensities: [128, 0, 128]);
    }

    await _checkController.forward();
    await Future.delayed(const Duration(milliseconds: 100));
    _contentController.forward();
  }

  @override
  void dispose() {
    _checkController.dispose();
    _contentController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.vertical(top: Radius.circular(AppRadius.xl)),
      ),
      child: SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            // Handle
            Container(
              margin: const EdgeInsets.only(top: 12),
              width: 40,
              height: 4,
              decoration: BoxDecoration(
                color: AppColors.border,
                borderRadius: BorderRadius.circular(2),
              ),
            ),

            const SizedBox(height: 24),

            // Success Checkmark
            AnimatedBuilder(
              animation: _checkController,
              builder: (context, child) {
                return Transform.scale(
                  scale: _checkScale.value,
                  child: Opacity(
                    opacity: _checkOpacity.value,
                    child: Container(
                      width: 80,
                      height: 80,
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(
                          colors: [AppColors.success, Color(0xFF34D399)],
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                        ),
                        shape: BoxShape.circle,
                        boxShadow: [
                          BoxShadow(
                            color: AppColors.success.withOpacity(0.4),
                            blurRadius: 20,
                            offset: const Offset(0, 8),
                          ),
                        ],
                      ),
                      child: const Icon(
                        Icons.check_rounded,
                        color: Colors.white,
                        size: 44,
                      ),
                    ),
                  ),
                );
              },
            ),

            const SizedBox(height: 20),

            // Content
            AnimatedBuilder(
              animation: _contentController,
              builder: (context, child) {
                return Transform.translate(
                  offset: Offset(0, _contentSlide.value),
                  child: Opacity(
                    opacity: _contentOpacity.value,
                    child: Padding(
                      padding: const EdgeInsets.symmetric(
                        horizontal: AppSpacing.lg,
                      ),
                      child: Column(
                        children: [
                          // Product Name
                          Text(
                            widget.result.primaryPrediction,
                            style: AppTypography.h2.copyWith(
                              fontWeight: FontWeight.bold,
                            ),
                            textAlign: TextAlign.center,
                          ),

                          const SizedBox(height: 8),

                          // Detection Badge
                          _buildDetectionBadge(),

                          const SizedBox(height: 28),

                          // Quantity Selector
                          Text(
                            'How many?',
                            style: AppTypography.bodyMedium.copyWith(
                              color: AppColors.textSecondary,
                            ),
                          ),

                          const SizedBox(height: 12),

                          _buildQuantitySelector(),

                          const SizedBox(height: 28),

                          // Add to Pantry Button
                          SizedBox(
                            width: double.infinity,
                            height: 56,
                            child: ElevatedButton(
                              onPressed: _isAddingToPantry
                                  ? null
                                  : () async {
                                      setState(() {
                                        _isAddingToPantry = true;
                                      });
                                      await widget.onAddToPantry(_selectedQuantity);
                                    },
                              style: ElevatedButton.styleFrom(
                                backgroundColor: AppColors.primary,
                                foregroundColor: Colors.white,
                                shape: RoundedRectangleBorder(
                                  borderRadius:
                                      BorderRadius.circular(AppRadius.md),
                                ),
                                elevation: 0,
                              ),
                              child: _isAddingToPantry
                                  ? const SizedBox(
                                      width: 24,
                                      height: 24,
                                      child: CircularProgressIndicator(
                                        color: Colors.white,
                                        strokeWidth: 2.5,
                                      ),
                                    )
                                  : Row(
                                      mainAxisAlignment: MainAxisAlignment.center,
                                      children: [
                                        const Icon(Icons.add_rounded, size: 22),
                                        const SizedBox(width: 8),
                                        Text(
                                          'Add to Pantry',
                                          style: AppTypography.labelLarge.copyWith(
                                            color: Colors.white,
                                            fontWeight: FontWeight.w600,
                                          ),
                                        ),
                                      ],
                                    ),
                            ),
                          ),

                          const SizedBox(height: 12),

                          // Scan Another Button
                          TextButton(
                            onPressed: widget.onScanAnother,
                            child: Text(
                              'Scan Another',
                              style: AppTypography.labelMedium.copyWith(
                                color: AppColors.textSecondary,
                              ),
                            ),
                          ),

                          const SizedBox(height: 16),
                        ],
                      ),
                    ),
                  ),
                );
              },
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildDetectionBadge() {
    final isBarcode = widget.result.detectionType == 'barcode';
    final confidence = (widget.result.confidence * 100).toInt();

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      decoration: BoxDecoration(
        color: isBarcode
            ? AppColors.primary.withOpacity(0.1)
            : AppColors.accent.withOpacity(0.1),
        borderRadius: BorderRadius.circular(AppRadius.xl),
        border: Border.all(
          color: isBarcode
              ? AppColors.primary.withOpacity(0.3)
              : AppColors.accent.withOpacity(0.3),
        ),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            isBarcode ? Icons.qr_code_rounded : Icons.auto_awesome,
            size: 14,
            color: isBarcode ? AppColors.primary : AppColors.accent,
          ),
          const SizedBox(width: 6),
          Text(
            isBarcode ? 'Barcode Scan' : 'AI Detection • $confidence%',
            style: AppTypography.labelSmall.copyWith(
              color: isBarcode ? AppColors.primary : AppColors.accent,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildQuantitySelector() {
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        for (int i = 1; i <= 3; i++) ...[
          _buildQuantityButton(i),
          if (i < 3) const SizedBox(width: 12),
        ],
        const SizedBox(width: 12),
        _buildCustomQuantityButton(),
      ],
    );
  }

  Widget _buildQuantityButton(int quantity) {
    final isSelected = _selectedQuantity == quantity;

    return GestureDetector(
      onTap: () {
        setState(() {
          _selectedQuantity = quantity;
        });
        _triggerHaptic();
      },
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        width: 56,
        height: 56,
        decoration: BoxDecoration(
          color: isSelected ? AppColors.primary : AppColors.cardBackground,
          borderRadius: BorderRadius.circular(AppRadius.md),
          border: Border.all(
            color: isSelected ? AppColors.primary : AppColors.border,
            width: isSelected ? 2 : 1,
          ),
          boxShadow: isSelected
              ? [
                  BoxShadow(
                    color: AppColors.primary.withOpacity(0.3),
                    blurRadius: 8,
                    offset: const Offset(0, 4),
                  ),
                ]
              : null,
        ),
        child: Center(
          child: Text(
            '$quantity',
            style: AppTypography.h3.copyWith(
              color: isSelected ? Colors.white : AppColors.textPrimary,
              fontWeight: FontWeight.bold,
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildCustomQuantityButton() {
    final isCustom = _selectedQuantity > 3;

    return GestureDetector(
      onTap: () => _showCustomQuantityDialog(),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        width: 56,
        height: 56,
        decoration: BoxDecoration(
          color: isCustom ? AppColors.primary : AppColors.cardBackground,
          borderRadius: BorderRadius.circular(AppRadius.md),
          border: Border.all(
            color: isCustom ? AppColors.primary : AppColors.border,
            width: isCustom ? 2 : 1,
          ),
        ),
        child: Center(
          child: isCustom
              ? Text(
                  '$_selectedQuantity',
                  style: AppTypography.h3.copyWith(
                    color: Colors.white,
                    fontWeight: FontWeight.bold,
                  ),
                )
              : Icon(
                  Icons.add_rounded,
                  color: AppColors.textSecondary,
                  size: 24,
                ),
        ),
      ),
    );
  }

  void _showCustomQuantityDialog() {
    final controller = TextEditingController(
      text: _selectedQuantity > 3 ? '$_selectedQuantity' : '',
    );

    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadius.lg),
        ),
        title: const Text('Enter Quantity'),
        content: TextField(
          controller: controller,
          keyboardType: TextInputType.number,
          autofocus: true,
          decoration: InputDecoration(
            hintText: 'Enter quantity',
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(AppRadius.md),
            ),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            onPressed: () {
              final value = int.tryParse(controller.text);
              if (value != null && value > 0) {
                setState(() {
                  _selectedQuantity = value;
                });
              }
              Navigator.pop(context);
            },
            child: const Text('Confirm'),
          ),
        ],
      ),
    );
  }

  Future<void> _triggerHaptic() async {
    if (!kIsWeb && (await Vibration.hasVibrator() ?? false)) {
      Vibration.vibrate(duration: 15, amplitude: 50);
    }
  }
}
