import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/theme/app_palette.dart';
import '../../../widgets/handwritten.dart';

class OrganizationIllustration extends StatelessWidget {
  const OrganizationIllustration({super.key, this.size = 150});

  final double size;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    return SizedBox(
      width: size,
      height: size,
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          Positioned(
            left: size * 0.05,
            top: size * 0.12,
            child: Container(
              width: size * 0.8,
              height: size * 0.8,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: palette.primarySoft.withValues(alpha: 0.6),
              ),
            ),
          ),
          const Positioned.fill(
            child: CustomPaint(painter: _BuildingsPainter()),
          ),
          Positioned(
            right: -size * 0.04,
            top: -size * 0.04,
            child: Container(
              padding: const EdgeInsets.fromLTRB(8, 6, 10, 6),
              decoration: BoxDecoration(
                color: context.colors.surface,
                borderRadius: BorderRadius.circular(AppRadius.md),
                boxShadow: [BoxShadow(color: palette.shadow, blurRadius: 10)],
              ),
              child: HandwrittenNote(
                'Same\nLearning\nStronger\nTeams',
                fontSize: size * 0.075,
                angle: -0.04,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _BuildingsPainter extends CustomPainter {
  const _BuildingsPainter();

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    Paint fill(Color c) => Paint()..color = c;
    Rect r(double l, double t, double rr, double b) =>
        Rect.fromLTRB(l * w, t * h, rr * w, b * h);

    canvas.drawOval(r(0.02, 0.9, 0.95, 1.0), fill(const Color(0x140B1B4D)));

    canvas.drawRect(r(0.12, 0.3, 0.42, 0.95), fill(AppColors.buildingBack));
    _windows(canvas, r(0.15, 0.36, 0.39, 0.9), 3, 6, AppColors.buildingFront);

    canvas
      ..drawRect(r(0.3, 0.42, 0.66, 0.96), fill(AppColors.buildingFront))
      ..drawRect(r(0.66, 0.45, 0.74, 0.96), fill(AppColors.buildingSide));
    _windows(canvas, r(0.34, 0.48, 0.62, 0.84), 3, 4, AppColors.buildingWindow);
    canvas.drawRect(r(0.44, 0.86, 0.52, 0.96), fill(AppColors.buildingWindow));

    canvas.drawRect(r(0.83, 0.72, 0.86, 0.96), fill(AppColors.treeTrunk));
    for (final (x, y, rad) in [
      (0.845, 0.62, 0.1),
      (0.79, 0.7, 0.08),
      (0.9, 0.7, 0.08),
    ]) {
      canvas.drawCircle(Offset(x * w, y * h), rad * w, fill(AppColors.leaf));
    }
    canvas.drawCircle(
      Offset(0.82 * w, 0.6 * h),
      0.05 * w,
      fill(AppColors.leafLight),
    );

    for (final (x, rad) in [(0.08, 0.06), (0.16, 0.045), (0.72, 0.05)]) {
      canvas.drawCircle(
        Offset(x * w, 0.93 * h),
        rad * w,
        fill(AppColors.leafLight),
      );
    }
  }

  void _windows(Canvas canvas, Rect area, int cols, int rows, Color color) {
    final gap = area.width * 0.12;
    final cw = (area.width - gap * (cols - 1)) / cols;
    final ch = (area.height - gap * (rows - 1)) / rows;
    final paint = Paint()..color = color;
    for (var c = 0; c < cols; c++) {
      for (var row = 0; row < rows; row++) {
        canvas.drawRect(
          Rect.fromLTWH(
            area.left + c * (cw + gap),
            area.top + row * (ch + gap),
            cw,
            ch,
          ),
          paint,
        );
      }
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
