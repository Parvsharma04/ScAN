import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:vibration/vibration.dart';
import 'dart:io';
import '../core/theme/app_theme.dart';
import '../models/detection_result.dart';
import '../models/grocery_item.dart';
import '../providers/pantry_provider.dart';
import 'package:uuid/uuid.dart';
import 'quantity_selector_sheet.dart';

class DetectionBottomSheet extends ConsumerStatefulWidget {
  final DetectionResult result;
  final String imagePath;

  const DetectionBottomSheet({
    super.key,
    required this.result,
    required this.imagePath,
  });

  @override
  ConsumerState<DetectionBottomSheet> createState() => _DetectionBottomSheetState();
}

class _DetectionBottomSheetState extends ConsumerState<DetectionBottomSheet> {
  late String selectedItem;
  bool _isEditing = false;

  @override
  void initState() {
    super.initState();
    selectedItem = widget.result.primaryPrediction;
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.vertical(
          top: Radius.circular(AppRadius.xl),
        ),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Handle
          Container(
            margin: const EdgeInsets.symmetric(vertical: AppSpacing.sm),
            width: 40,
            height: 4,
            decoration: BoxDecoration(
              color: AppColors.border,
              borderRadius: BorderRadius.circular(2),
            ),
          ),

          // Content
          Padding(
            padding: const EdgeInsets.all(AppSpacing.lg),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                // Image Preview
                Center(
                  child: Container(
                    width: 120,
                    height: 120,
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(AppRadius.md),
                      image: DecorationImage(
                        image: FileImage(File(widget.imagePath)),
                        fit: BoxFit.cover,
                      ),
                    ),
                  ),
                ),

                const SizedBox(height: AppSpacing.lg),

                // Detection Result
                if (_isEditing)
                  _buildEditMode()
                else
                  _buildDisplayMode(),

                const SizedBox(height: AppSpacing.lg),

                // Action Buttons
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton(
                        onPressed: () {
                          setState(() {
                            _isEditing = !_isEditing;
                          });
                        },
                        child: Text(_isEditing ? 'Cancel' : 'Edit'),
                      ),
                    ),
                    const SizedBox(width: AppSpacing.md),
                    Expanded(
                      flex: 2,
                      child: ElevatedButton(
                        onPressed: _onConfirm,
                        child: const Text('Confirm'),
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: AppSpacing.md),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildDisplayMode() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: Text(
                selectedItem,
                style: AppTypography.h2,
              ),
            ),
            _buildConfidencePill(widget.result.confidence),
          ],
        ),

        if (widget.result.alternatives.isNotEmpty) ...[
          const SizedBox(height: AppSpacing.md),
          Text(
            'Other possibilities:',
            style: AppTypography.labelMedium.copyWith(
              color: AppColors.textSecondary,
            ),
          ),
          const SizedBox(height: AppSpacing.sm),
          Wrap(
            spacing: AppSpacing.sm,
            runSpacing: AppSpacing.sm,
            children: widget.result.alternatives.map((alt) {
              return _buildAlternativeChip(alt.label);
            }).toList(),
          ),
        ],
      ],
    );
  }

  Widget _buildEditMode() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Correct the item name:',
          style: AppTypography.labelLarge,
        ),
        const SizedBox(height: AppSpacing.sm),
        TextField(
          controller: TextEditingController(text: selectedItem),
          decoration: const InputDecoration(
            hintText: 'Enter item name',
            prefixIcon: Icon(Icons.edit),
          ),
          onChanged: (value) {
            selectedItem = value;
          },
          autofocus: true,
        ),
      ],
    );
  }

  Widget _buildConfidencePill(double confidence) {
    final percentage = (confidence * 100).toInt();
    Color color;
    
    if (percentage >= 85) {
      color = AppColors.success;
    } else if (percentage >= 60) {
      color = AppColors.warning;
    } else {
      color = AppColors.error;
    }

    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.sm,
        vertical: AppSpacing.xs,
      ),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(AppRadius.full),
        border: Border.all(color: color),
      ),
      child: Text(
        '$percentage%',
        style: AppTypography.labelSmall.copyWith(
          color: color,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }

  Widget _buildAlternativeChip(String label) {
    final isSelected = selectedItem == label;
    
    return GestureDetector(
      onTap: () {
        setState(() {
          selectedItem = label;
          _isEditing = false;
        });
      },
      child: Container(
        padding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.md,
          vertical: AppSpacing.sm,
        ),
        decoration: BoxDecoration(
          color: isSelected 
              ? AppColors.primary.withOpacity(0.1)
              : AppColors.cardBackground,
          borderRadius: BorderRadius.circular(AppRadius.full),
          border: Border.all(
            color: isSelected ? AppColors.primary : AppColors.border,
          ),
        ),
        child: Text(
          label,
          style: AppTypography.labelMedium.copyWith(
            color: isSelected ? AppColors.primary : AppColors.textPrimary,
          ),
        ),
      ),
    );
  }

  Future<void> _onConfirm() async {
    // Haptic feedback
    if (await Vibration.hasVibrator() ?? false) {
      Vibration.vibrate(duration: 100);
    }

    if (mounted) {
      Navigator.pop(context);
      
      // Show quantity selector
      await showModalBottomSheet(
        context: context,
        isScrollControlled: true,
        backgroundColor: Colors.transparent,
        builder: (context) => QuantitySelectorSheet(
          itemName: selectedItem,
          imagePath: widget.imagePath,
          onAdd: (item) {
            ref.read(pantryProvider.notifier).addItem(item);
            
            if (mounted) {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                  content: Text('${item.name} added to pantry'),
                  behavior: SnackBarBehavior.floating,
                  backgroundColor: AppColors.success,
                ),
              );
            }
          },
        ),
      );
    }
  }
}
