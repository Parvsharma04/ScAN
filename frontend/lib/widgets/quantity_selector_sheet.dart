import 'package:flutter/material.dart';
import 'package:vibration/vibration.dart';
import 'dart:io';
import '../core/theme/app_theme.dart';
import '../models/grocery_item.dart';
import 'package:uuid/uuid.dart';

class QuantitySelectorSheet extends StatefulWidget {
  final String itemName;
  final String imagePath;
  final Function(GroceryItem) onAdd;

  const QuantitySelectorSheet({
    super.key,
    required this.itemName,
    required this.imagePath,
    required this.onAdd,
  });

  @override
  State<QuantitySelectorSheet> createState() => _QuantitySelectorSheetState();
}

class _QuantitySelectorSheetState extends State<QuantitySelectorSheet> {
  double _quantity = 1;
  String _unit = 'pcs';
  String _freshness = 'fresh';
  String _category = 'Other';

  final List<String> _units = ['pcs', 'g', 'kg', 'L', 'mL'];
  final List<String> _freshnessOptions = ['fresh', 'cooked', 'frozen'];
  final List<String> _categories = [
    'Vegetables',
    'Fruits',
    'Dairy',
    'Grains',
    'Spices',
    'Snacks',
    'Beverages',
    'Other',
  ];

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: EdgeInsets.only(
        bottom: MediaQuery.of(context).viewInsets.bottom,
      ),
      decoration: const BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.vertical(
          top: Radius.circular(AppRadius.xl),
        ),
      ),
      child: SingleChildScrollView(
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.lg),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Handle
              Center(
                child: Container(
                  margin: const EdgeInsets.only(bottom: AppSpacing.md),
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: AppColors.border,
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),

              Text(
                'Add to Pantry',
                style: AppTypography.h3,
              ),

              const SizedBox(height: AppSpacing.lg),

              // Item Preview
              Row(
                children: [
                  Container(
                    width: 60,
                    height: 60,
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(AppRadius.sm),
                      image: DecorationImage(
                        image: FileImage(File(widget.imagePath)),
                        fit: BoxFit.cover,
                      ),
                    ),
                  ),
                  const SizedBox(width: AppSpacing.md),
                  Expanded(
                    child: Text(
                      widget.itemName,
                      style: AppTypography.h4,
                    ),
                  ),
                ],
              ),

              const SizedBox(height: AppSpacing.xl),

              // Quantity Selector
              Text(
                'Quantity',
                style: AppTypography.labelLarge,
              ),
              const SizedBox(height: AppSpacing.sm),
              Row(
                children: [
                  _buildQuantityButton(
                    icon: Icons.remove,
                    onTap: () {
                      setState(() {
                        if (_quantity > 0.5) {
                          _quantity -= (_unit == 'g' || _unit == 'mL') ? 50 : 0.5;
                        }
                      });
                      _vibrate();
                    },
                  ),
                  Expanded(
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        vertical: AppSpacing.md,
                      ),
                      child: Center(
                        child: Text(
                          _quantity.toString(),
                          style: AppTypography.h2,
                        ),
                      ),
                    ),
                  ),
                  _buildQuantityButton(
                    icon: Icons.add,
                    onTap: () {
                      setState(() {
                        _quantity += (_unit == 'g' || _unit == 'mL') ? 50 : 0.5;
                      });
                      _vibrate();
                    },
                  ),
                ],
              ),

              const SizedBox(height: AppSpacing.lg),

              // Unit Selector
              Text(
                'Unit',
                style: AppTypography.labelLarge,
              ),
              const SizedBox(height: AppSpacing.sm),
              Wrap(
                spacing: AppSpacing.sm,
                runSpacing: AppSpacing.sm,
                children: _units.map((unit) {
                  final isSelected = _unit == unit;
                  return GestureDetector(
                    onTap: () {
                      setState(() {
                        _unit = unit;
                        // Reset quantity when changing unit
                        if (unit == 'g' || unit == 'mL') {
                          _quantity = 100;
                        } else {
                          _quantity = 1;
                        }
                      });
                      _vibrate();
                    },
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: AppSpacing.lg,
                        vertical: AppSpacing.sm,
                      ),
                      decoration: BoxDecoration(
                        color: isSelected
                            ? AppColors.primary
                            : AppColors.cardBackground,
                        borderRadius: BorderRadius.circular(AppRadius.md),
                        border: Border.all(
                          color: isSelected
                              ? AppColors.primary
                              : AppColors.border,
                        ),
                      ),
                      child: Text(
                        unit,
                        style: AppTypography.labelMedium.copyWith(
                          color: isSelected
                              ? Colors.white
                              : AppColors.textPrimary,
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),

              const SizedBox(height: AppSpacing.lg),

              // Category Selector
              Text(
                'Category',
                style: AppTypography.labelLarge,
              ),
              const SizedBox(height: AppSpacing.sm),
              DropdownButtonFormField<String>(
                value: _category,
                decoration: const InputDecoration(
                  prefixIcon: Icon(Icons.category),
                ),
                items: _categories.map((category) {
                  return DropdownMenuItem(
                    value: category,
                    child: Text(category),
                  );
                }).toList(),
                onChanged: (value) {
                  setState(() {
                    _category = value!;
                  });
                },
              ),

              const SizedBox(height: AppSpacing.lg),

              // Freshness Selector
              Text(
                'State',
                style: AppTypography.labelLarge,
              ),
              const SizedBox(height: AppSpacing.sm),
              Row(
                children: _freshnessOptions.map((freshness) {
                  final isSelected = _freshness == freshness;
                  return Expanded(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(
                        horizontal: AppSpacing.xs,
                      ),
                      child: GestureDetector(
                        onTap: () {
                          setState(() {
                            _freshness = freshness;
                          });
                          _vibrate();
                        },
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            vertical: AppSpacing.md,
                          ),
                          decoration: BoxDecoration(
                            color: isSelected
                                ? AppColors.primary.withOpacity(0.1)
                                : AppColors.cardBackground,
                            borderRadius: BorderRadius.circular(AppRadius.md),
                            border: Border.all(
                              color: isSelected
                                  ? AppColors.primary
                                  : AppColors.border,
                            ),
                          ),
                          child: Column(
                            children: [
                              Icon(
                                _getFreshnessIcon(freshness),
                                color: isSelected
                                    ? AppColors.primary
                                    : AppColors.textSecondary,
                              ),
                              const SizedBox(height: AppSpacing.xs),
                              Text(
                                freshness.substring(0, 1).toUpperCase() +
                                    freshness.substring(1),
                                style: AppTypography.labelSmall.copyWith(
                                  color: isSelected
                                      ? AppColors.primary
                                      : AppColors.textPrimary,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),

              const SizedBox(height: AppSpacing.xl),

              // Add Button
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: _onAddToPantry,
                  style: ElevatedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(
                      vertical: AppSpacing.md,
                    ),
                  ),
                  child: const Text('Add to Pantry'),
                ),
              ),

              const SizedBox(height: AppSpacing.md),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildQuantityButton({
    required IconData icon,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(AppSpacing.md),
        decoration: BoxDecoration(
          color: AppColors.primary,
          borderRadius: BorderRadius.circular(AppRadius.md),
        ),
        child: Icon(
          icon,
          color: Colors.white,
          size: 28,
        ),
      ),
    );
  }

  IconData _getFreshnessIcon(String freshness) {
    switch (freshness) {
      case 'fresh':
        return Icons.eco;
      case 'cooked':
        return Icons.restaurant;
      case 'frozen':
        return Icons.ac_unit;
      default:
        return Icons.help;
    }
  }

  Future<void> _vibrate() async {
    if (await Vibration.hasVibrator() ?? false) {
      Vibration.vibrate(duration: 50);
    }
  }

  void _onAddToPantry() async {
    final item = GroceryItem(
      id: const Uuid().v4(),
      name: widget.itemName,
      category: _category,
      quantity: _quantity,
      unit: _unit,
      freshness: _freshness,
      addedDate: DateTime.now(),
      imageUrl: widget.imagePath,
    );

    // Success vibration
    if (await Vibration.hasVibrator() ?? false) {
      Vibration.vibrate(duration: 200);
    }

    widget.onAdd(item);
    
    if (mounted) {
      Navigator.pop(context);
    }
  }
}
