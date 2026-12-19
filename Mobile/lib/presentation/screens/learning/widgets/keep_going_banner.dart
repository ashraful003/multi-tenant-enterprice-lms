import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/theme/app_palette.dart';

class KeepGoingBanner extends StatelessWidget {
  const KeepGoingBanner({
    super.key,
    this.title = 'Keep Going!',
    this.message =
        'You’re on the right track. Complete your courses and build a '
        'better tomorrow.',
    this.icon,
  });

  final String title;
  final String message;

  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final primary = context.colors.primary;
    return Container(
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(AppRadius.lg),
        gradient: LinearGradient(
          colors: [
            palette.primarySoft,
            palette.primarySoft.withValues(alpha: 0.5),
          ],
        ),
      ),
      child: Stack(
        children: [
          Positioned(
            right: 0,
            bottom: 0,
            width: 88,
            height: 64,
            child: CustomPaint(painter: _RisingBarsPainter(primary)),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(
              AppSpacing.md,
              AppSpacing.md,
              84,
              AppSpacing.md,
            ),
            child: Row(
              children: [
                SizedBox.square(
                  dimension: 46,
                  child: icon != null
                      ? Icon(icon, color: primary, size: 40)
                      : CustomPaint(painter: _TargetPainter(primary)),
                ),
                const SizedBox(width: AppSpacing.md),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        title,
                        style: context.text.titleSmall?.copyWith(
                          fontSize: 15,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        message,
                        style: context.text.bodySmall?.copyWith(
                          fontSize: 12,
                          height: 1.35,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _TargetPainter extends CustomPainter {
  const _TargetPainter(this.color);
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final c = Offset(size.width * 0.46, size.height * 0.54);
    final r = size.width * 0.42;
    final ring = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = r * 0.16;
    canvas
      ..drawCircle(c, r, ring)
      ..drawCircle(c, r * 0.58, ring)
      ..drawCircle(c, r * 0.18, Paint()..color = color);

    final tail = Offset(size.width * 0.96, size.height * 0.08);
    final shaft = Paint()
      ..color = color
      ..strokeWidth = r * 0.12
      ..strokeCap = StrokeCap.round;
    canvas.drawLine(tail, c, shaft);
    final dir = (tail - c).direction;
    for (final side in [-0.55, 0.55]) {
      final a = dir + side;
      canvas.drawLine(
        tail,
        tail - Offset(math.cos(a), math.sin(a)) * r * 0.42,
        shaft,
      );
    }
  }

  @override
  bool shouldRepaint(_TargetPainter old) => old.color != color;
}

class _RisingBarsPainter extends CustomPainter {
  const _RisingBarsPainter(this.color);
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    const heights = [0.28, 0.44, 0.62, 0.84];
    const alphas = [0.22, 0.32, 0.45, 1.0];
    final barW = size.width * 0.13;
    final gap = size.width * 0.06;
    var x = size.width * 0.12;
    for (var i = 0; i < heights.length; i++) {
      final h = size.height * heights[i];
      canvas.drawRRect(
        RRect.fromRectAndCorners(
          Rect.fromLTWH(x, size.height - h, barW, h),
          topLeft: const Radius.circular(3),
          topRight: const Radius.circular(3),
        ),
        Paint()..color = color.withValues(alpha: alphas[i]),
      );
      x += barW + gap;
    }

    final trail = Paint()
      ..color = color.withValues(alpha: 0.35)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.2;
    final path = Path()
      ..moveTo(0, size.height * 0.62)
      ..quadraticBezierTo(
        size.width * 0.4,
        size.height * 0.55,
        size.width * 0.78,
        size.height * 0.12,
      );
    for (final metric in path.computeMetrics()) {
      for (var d = 0.0; d < metric.length; d += 6) {
        canvas.drawPath(metric.extractPath(d, d + 3), trail);
      }
    }

    final tip = Offset(size.width * 0.96, size.height * 0.02);
    final plane = Path()
      ..moveTo(tip.dx, tip.dy)
      ..lineTo(size.width * 0.72, size.height * 0.14)
      ..lineTo(size.width * 0.82, size.height * 0.18)
      ..lineTo(size.width * 0.84, size.height * 0.30)
      ..close();
    canvas.drawPath(plane, Paint()..color = color);
  }

  @override
  bool shouldRepaint(_RisingBarsPainter old) => old.color != color;
}
