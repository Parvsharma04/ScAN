import 'package:flutter/material.dart';
import '../core/theme/app_theme.dart';

enum ScanMode { barcode, ai }

class AnimatedViewfinder extends StatelessWidget {
  final ScanMode mode;
  final Animation<double> scanLineAnimation;
  final bool isProcessing;

  const AnimatedViewfinder({
    super.key,
    required this.mode,
    required this.scanLineAnimation,
    this.isProcessing = false,
  });

  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.of(context).size;
    final viewfinderSize = size.width * 0.72;

    return Stack(
      children: [
        // Dark overlay with cutout
        CustomPaint(
          size: size,
          painter: ViewfinderOverlayPainter(
            viewfinderSize: viewfinderSize,
            mode: mode,
          ),
        ),

        // Animated corner brackets
        Center(
          child: SizedBox(
            width: viewfinderSize,
            height: mode == ScanMode.barcode ? viewfinderSize * 0.6 : viewfinderSize,
            child: CustomPaint(
              painter: CornerBracketsPainter(
                isActive: !isProcessing,
                mode: mode,
              ),
            ),
          ),
        ),

        // Scan line animation
        if (!isProcessing)
          Center(
            child: SizedBox(
              width: viewfinderSize,
              height: mode == ScanMode.barcode ? viewfinderSize * 0.6 : viewfinderSize,
              child: AnimatedBuilder(
                animation: scanLineAnimation,
                builder: (context, child) {
                  return CustomPaint(
                    painter: ScanLinePainter(
                      progress: scanLineAnimation.value,
                      mode: mode,
                    ),
                  );
                },
              ),
            ),
          ),

        // Mode indicator at bottom of viewfinder
        Center(
          child: Transform.translate(
            offset: Offset(0, (mode == ScanMode.barcode ? viewfinderSize * 0.3 : viewfinderSize * 0.5) + 20),
            child: AnimatedSwitcher(
              duration: const Duration(milliseconds: 300),
              child: Container(
                key: ValueKey(mode),
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                decoration: BoxDecoration(
                  color: mode == ScanMode.barcode 
                      ? AppColors.primary.withOpacity(0.9)
                      : AppColors.accent.withOpacity(0.9),
                  borderRadius: BorderRadius.circular(AppRadius.sm),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      mode == ScanMode.barcode 
                          ? Icons.qr_code_scanner_rounded 
                          : Icons.auto_awesome,
                      color: Colors.white,
                      size: 14,
                    ),
                    const SizedBox(width: 6),
                    Text(
                      mode == ScanMode.barcode ? 'Barcode Mode' : 'AI Mode',
                      style: AppTypography.labelSmall.copyWith(
                        color: Colors.white,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }
}

class ViewfinderOverlayPainter extends CustomPainter {
  final double viewfinderSize;
  final ScanMode mode;

  ViewfinderOverlayPainter({
    required this.viewfinderSize,
    required this.mode,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()..color = Colors.black.withOpacity(0.6);

    final viewfinderHeight = mode == ScanMode.barcode 
        ? viewfinderSize * 0.6 
        : viewfinderSize;

    final rect = Rect.fromCenter(
      center: Offset(size.width / 2, size.height / 2),
      width: viewfinderSize,
      height: viewfinderHeight,
    );

    final path = Path()
      ..addRect(Rect.fromLTWH(0, 0, size.width, size.height))
      ..addRRect(RRect.fromRectAndRadius(rect, const Radius.circular(16)))
      ..fillType = PathFillType.evenOdd;

    canvas.drawPath(path, paint);
  }

  @override
  bool shouldRepaint(ViewfinderOverlayPainter oldDelegate) {
    return oldDelegate.mode != mode;
  }
}

class CornerBracketsPainter extends CustomPainter {
  final bool isActive;
  final ScanMode mode;

  CornerBracketsPainter({
    required this.isActive,
    required this.mode,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final color = isActive 
        ? (mode == ScanMode.barcode ? AppColors.primary : AppColors.accent)
        : AppColors.primary.withOpacity(0.5);

    final paint = Paint()
      ..color = color
      ..strokeWidth = 4
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round;

    final glowPaint = Paint()
      ..color = color.withOpacity(0.4)
      ..strokeWidth = 8
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round
      ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 6);

    const cornerLength = 40.0;
    const padding = 4.0;

    final rect = Rect.fromLTWH(padding, padding, size.width - padding * 2, size.height - padding * 2);

    // Draw glow first
    if (isActive) {
      _drawCorners(canvas, rect, cornerLength, glowPaint);
    }
    
    // Draw solid corners
    _drawCorners(canvas, rect, cornerLength, paint);
  }

  void _drawCorners(Canvas canvas, Rect rect, double cornerLength, Paint paint) {
    // Top-left
    canvas.drawLine(rect.topLeft, rect.topLeft + Offset(cornerLength, 0), paint);
    canvas.drawLine(rect.topLeft, rect.topLeft + Offset(0, cornerLength), paint);

    // Top-right
    canvas.drawLine(rect.topRight, rect.topRight + Offset(-cornerLength, 0), paint);
    canvas.drawLine(rect.topRight, rect.topRight + Offset(0, cornerLength), paint);

    // Bottom-left
    canvas.drawLine(rect.bottomLeft, rect.bottomLeft + Offset(cornerLength, 0), paint);
    canvas.drawLine(rect.bottomLeft, rect.bottomLeft + Offset(0, -cornerLength), paint);

    // Bottom-right
    canvas.drawLine(rect.bottomRight, rect.bottomRight + Offset(-cornerLength, 0), paint);
    canvas.drawLine(rect.bottomRight, rect.bottomRight + Offset(0, -cornerLength), paint);
  }

  @override
  bool shouldRepaint(CornerBracketsPainter oldDelegate) {
    return oldDelegate.isActive != isActive || oldDelegate.mode != mode;
  }
}

class ScanLinePainter extends CustomPainter {
  final double progress;
  final ScanMode mode;

  ScanLinePainter({
    required this.progress,
    required this.mode,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final color = mode == ScanMode.barcode ? AppColors.primary : AppColors.accent;
    
    // Calculate Y position (bouncing effect)
    final yProgress = progress < 0.5 
        ? progress * 2 
        : 2 - progress * 2;
    final y = size.height * 0.1 + (size.height * 0.8 * yProgress);

    final paint = Paint()
      ..shader = LinearGradient(
        colors: [
          Colors.transparent,
          color.withOpacity(0.8),
          color,
          color.withOpacity(0.8),
          Colors.transparent,
        ],
        stops: const [0.0, 0.2, 0.5, 0.8, 1.0],
      ).createShader(Rect.fromLTWH(0, y - 2, size.width, 4));

    // Draw scan line
    canvas.drawRect(
      Rect.fromLTWH(20, y - 1, size.width - 40, 2),
      paint,
    );

    // Draw glow effect
    final glowPaint = Paint()
      ..color = color.withOpacity(0.3)
      ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 10);
    
    canvas.drawRect(
      Rect.fromLTWH(20, y - 4, size.width - 40, 8),
      glowPaint,
    );
  }

  @override
  bool shouldRepaint(ScanLinePainter oldDelegate) {
    return oldDelegate.progress != progress || oldDelegate.mode != mode;
  }
}
