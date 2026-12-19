import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';

class SplashLandscape extends StatelessWidget {
  const SplashLandscape({super.key});

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, c) {
        final height = c.maxHeight.clamp(0.0, c.maxWidth / 1.3);
        return Align(
          alignment: Alignment.bottomCenter,
          child: SizedBox(
            width: c.maxWidth,
            height: height,
            child: const CustomPaint(painter: _LandscapePainter()),
          ),
        );
      },
    );
  }
}

class _LandscapePainter extends CustomPainter {
  const _LandscapePainter();

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    Offset p(double x, double y) => Offset(x * w, y * h);
    Paint fill(Color c, [double opacity = 1]) =>
        Paint()..color = c.withValues(alpha: opacity);

    Path hill(List<Offset> pts) {
      final path = Path()..moveTo(0, h);
      path.lineTo(pts.first.dx, pts.first.dy);
      for (var i = 1; i < pts.length - 1; i += 2) {
        path.quadraticBezierTo(
          pts[i].dx,
          pts[i].dy,
          pts[i + 1].dx,
          pts[i + 1].dy,
        );
      }
      return path
        ..lineTo(w, h)
        ..close();
    }

    canvas.drawCircle(p(0.74, 0.30), 0.15 * w, fill(AppColors.mistFar));

    canvas.drawPath(
      hill([
        p(0, 0.34),
        p(0.18, 0.16),
        p(0.38, 0.42),
        p(0.55, 0.30),
        p(0.72, 0.46),
        p(0.9, 0.40),
        p(1, 0.44),
      ]),
      fill(AppColors.mistFar),
    );

    final building = fill(AppColors.mistNear, 0.85);
    for (final (l, t, r) in [
      (0.58, 0.44, 0.64),
      (0.63, 0.38, 0.70),
      (0.70, 0.30, 0.77),
      (0.84, 0.16, 0.93),
      (0.93, 0.34, 1.0),
    ]) {
      canvas.drawRect(Rect.fromLTRB(l * w, t * h, r * w, 0.62 * h), building);
    }
    canvas.drawRect(
      Rect.fromLTRB(0.77 * w, 0.36 * h, 0.84 * w, 0.62 * h),
      fill(AppColors.mistMid),
    );
    canvas.drawLine(
      p(0.855, 0.16),
      p(0.855, 0.0),
      Paint()
        ..color = AppColors.mistDeep
        ..strokeWidth = 0.006 * w,
    );
    canvas.drawPath(
      Path()
        ..moveTo(p(0.858, 0.01).dx, p(0.858, 0.01).dy)
        ..quadraticBezierTo(
          p(0.9, 0.0).dx,
          p(0.9, 0.0).dy,
          p(0.94, 0.04).dx,
          p(0.94, 0.04).dy,
        )
        ..quadraticBezierTo(
          p(0.9, 0.05).dx,
          p(0.9, 0.05).dy,
          p(0.858, 0.08).dx,
          p(0.858, 0.08).dy,
        )
        ..close(),
      fill(AppColors.splashAccent, 0.8),
    );

    canvas.drawPath(
      hill([
        p(0, 0.50),
        p(0.2, 0.40),
        p(0.42, 0.56),
        p(0.66, 0.66),
        p(0.86, 0.56),
        p(0.96, 0.52),
        p(1, 0.54),
      ]),
      fill(AppColors.mistMid),
    );

    canvas.drawPath(
      Path()
        ..moveTo(p(0.30, 1.0).dx, p(0.30, 1.0).dy)
        ..cubicTo(
          p(0.62, 0.86).dx,
          p(0.62, 0.86).dy,
          p(0.36, 0.76).dx,
          p(0.36, 0.76).dy,
          p(0.56, 0.68).dx,
          p(0.56, 0.68).dy,
        )
        ..quadraticBezierTo(
          p(0.66, 0.64).dx,
          p(0.66, 0.64).dy,
          p(0.72, 0.62).dx,
          p(0.72, 0.62).dy,
        )
        ..lineTo(p(0.74, 0.625).dx, p(0.74, 0.625).dy)
        ..quadraticBezierTo(
          p(0.64, 0.68).dx,
          p(0.64, 0.68).dy,
          p(0.52, 0.74).dx,
          p(0.52, 0.74).dy,
        )
        ..cubicTo(
          p(0.42, 0.80).dx,
          p(0.42, 0.80).dy,
          p(0.80, 0.88).dx,
          p(0.80, 0.88).dy,
          p(0.56, 1.0).dx,
          p(0.56, 1.0).dy,
        )
        ..close(),
      fill(Colors.white, 0.9),
    );

    canvas.drawPath(
      hill([
        p(0, 0.74),
        p(0.18, 0.74),
        p(0.34, 0.84),
        p(0.44, 0.92),
        p(0.6, 1.0),
      ]),
      fill(AppColors.mistNear),
    );

    final tree = fill(AppColors.mistDeep, 0.9);
    for (final (x, y, r) in [
      (0.02, 0.70, 0.07),
      (0.08, 0.66, 0.06),
      (0.13, 0.71, 0.05),
      (0.0, 0.78, 0.08),
    ]) {
      canvas.drawCircle(p(x, y), r * w, tree);
    }

    final body = fill(AppColors.silhouette);
    canvas.drawCircle(p(0.30, 0.44), 0.028 * w, body);
    canvas.drawRRect(
      RRect.fromLTRBR(
        0.276 * w,
        0.49 * h,
        0.33 * w,
        0.66 * h,
        Radius.circular(0.012 * w),
      ),
      body,
    );
    canvas.drawRRect(
      RRect.fromLTRBR(
        0.245 * w,
        0.50 * h,
        0.286 * w,
        0.62 * h,
        Radius.circular(0.014 * w),
      ),
      fill(AppColors.mistDeep),
    );
    final limb = Paint()
      ..color = AppColors.silhouette
      ..strokeWidth = 0.022 * w
      ..strokeCap = StrokeCap.round;
    canvas.drawLine(p(0.29, 0.65), p(0.285, 0.80), limb);
    canvas.drawLine(p(0.318, 0.65), p(0.322, 0.80), limb);
    canvas.drawLine(p(0.326, 0.51), p(0.338, 0.62), limb);

    canvas.drawRect(
      Offset.zero & size,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [
            Color(0x00F1F6FC),
            Color(0x00F1F6FC),
            AppColors.splashBottom,
          ],
          stops: [0, 0.78, 1],
        ).createShader(Offset.zero & size),
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
