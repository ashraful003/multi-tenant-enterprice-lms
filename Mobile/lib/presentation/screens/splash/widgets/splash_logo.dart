import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';

class SplashLogoMark extends StatelessWidget {
  const SplashLogoMark({super.key, this.height = 120});

  final double height;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: height * 0.86,
      height: height,
      child: const CustomPaint(painter: _PMarkPainter()),
    );
  }
}

class _PMarkPainter extends CustomPainter {
  const _PMarkPainter();

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    Offset p(double x, double y) => Offset(x * w, y * h);

    final stem = Path()
      ..addRRect(
        RRect.fromLTRBAndCorners(
          0,
          0,
          0.36 * w,
          h,
          topLeft: Radius.circular(0.05 * w),
          bottomLeft: Radius.circular(0.04 * w),
          bottomRight: Radius.circular(0.04 * w),
        ),
      );
    final bowl = Path()
      ..addRRect(
        RRect.fromLTRBAndCorners(
          0,
          0,
          w,
          0.64 * h,
          topLeft: Radius.circular(0.05 * w),
          topRight: Radius.circular(0.32 * h),
          bottomRight: Radius.circular(0.32 * h),
        ),
      );
    final letter = Path.combine(PathOperation.union, stem, bowl);

    canvas.drawPath(
      letter,
      Paint()
        ..shader = const LinearGradient(
          colors: [AppColors.logoCyan, AppColors.logoBlue, AppColors.logoNavy],
          stops: [0.0, 0.5, 1.0],
          begin: Alignment.bottomLeft,
          end: Alignment.topRight,
        ).createShader(Offset.zero & size),
    );

    final white = Paint()..color = Colors.white;

    canvas.drawPath(
      Path()
        ..moveTo(p(0, 0.86).dx, p(0, 0.86).dy)
        ..quadraticBezierTo(
          p(0.14, 0.58).dx,
          p(0.14, 0.58).dy,
          p(0.5, 0.5).dx,
          p(0.5, 0.5).dy,
        ),
      Paint()
        ..color = Colors.white
        ..style = PaintingStyle.stroke
        ..strokeWidth = 0.07 * w
        ..strokeCap = StrokeCap.round,
    );

    final base = Path()
      ..moveTo(p(0.36, 0.30).dx, p(0.36, 0.30).dy)
      ..lineTo(p(0.76, 0.30).dx, p(0.76, 0.30).dy)
      ..lineTo(p(0.73, 0.44).dx, p(0.73, 0.44).dy)
      ..quadraticBezierTo(
        p(0.56, 0.50).dx,
        p(0.56, 0.50).dy,
        p(0.39, 0.44).dx,
        p(0.39, 0.44).dy,
      )
      ..close();
    canvas.drawPath(base, white);

    final board = Path()
      ..moveTo(p(0.56, 0.12).dx, p(0.56, 0.12).dy)
      ..lineTo(p(0.92, 0.26).dx, p(0.92, 0.26).dy)
      ..lineTo(p(0.56, 0.38).dx, p(0.56, 0.38).dy)
      ..lineTo(p(0.20, 0.26).dx, p(0.20, 0.26).dy)
      ..close();
    canvas.drawPath(board, white);
    canvas.drawPath(
      board,
      Paint()
        ..color = AppColors.logoNavy
        ..style = PaintingStyle.stroke
        ..strokeWidth = 0.018 * w
        ..strokeJoin = StrokeJoin.round,
    );

    final tassel = Paint()
      ..color = AppColors.logoNavy
      ..strokeWidth = 0.025 * w
      ..strokeCap = StrokeCap.round;
    canvas.drawLine(p(0.80, 0.28), p(0.80, 0.42), tassel);
    canvas.drawOval(
      Rect.fromCenter(center: p(0.80, 0.44), width: 0.06 * w, height: 0.07 * h),
      Paint()..color = AppColors.logoNavy,
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
