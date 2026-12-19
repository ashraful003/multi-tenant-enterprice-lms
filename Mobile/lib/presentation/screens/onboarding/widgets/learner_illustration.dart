import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';

class LearnerIllustration extends StatelessWidget {
  const LearnerIllustration({super.key});

  @override
  Widget build(BuildContext context) {
    return const AspectRatio(
      aspectRatio: 1,
      child: CustomPaint(painter: _LearnerPainter()),
    );
  }
}

class _LearnerPainter extends CustomPainter {
  const _LearnerPainter();

  @override
  void paint(Canvas canvas, Size size) {
    final s = size.shortestSide;
    Offset p(double x, double y) => Offset(x * s, y * s);
    Paint fill(Color c) => Paint()..color = c;
    Paint stroke(Color c, double width) => Paint()
      ..color = c
      ..style = PaintingStyle.stroke
      ..strokeWidth = width * s
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;
    void oval(Offset c, double w, double h, Paint paint, [double angle = 0]) {
      canvas
        ..save()
        ..translate(c.dx, c.dy)
        ..rotate(angle)
        ..drawOval(
          Rect.fromCenter(center: Offset.zero, width: w * s, height: h * s),
          paint,
        )
        ..restore();
    }

    Path limb(List<Offset> pts) {
      final path = Path()..moveTo(pts[0].dx, pts[0].dy);
      for (final pt in pts.skip(1)) {
        path.lineTo(pt.dx, pt.dy);
      }
      return path;
    }

    oval(p(0.5, 0.94), 0.86, 0.07, fill(const Color(0x14000000)));

    final leafBase = p(0.11, 0.74);
    for (final (angle, color) in [
      (-0.75, AppColors.leaf),
      (-0.4, AppColors.leafLight),
      (-0.08, AppColors.leaf),
      (0.25, AppColors.leafLight),
      (0.55, AppColors.leaf),
    ]) {
      canvas
        ..save()
        ..translate(leafBase.dx, leafBase.dy)
        ..rotate(angle)
        ..drawOval(
          Rect.fromCenter(
            center: Offset(0, -0.14 * s),
            width: 0.075 * s,
            height: 0.27 * s,
          ),
          fill(color),
        )
        ..drawLine(
          Offset.zero,
          Offset(0, -0.24 * s),
          stroke(AppColors.leaf.withValues(alpha: 0.6), 0.006),
        )
        ..restore();
    }
    final pot = RRect.fromLTRBR(
      0.02 * s,
      0.73 * s,
      0.20 * s,
      0.95 * s,
      Radius.circular(0.035 * s),
    );
    canvas
      ..drawRRect(pot.shift(Offset(0, 0.01 * s)), fill(const Color(0x1A0B1B4D)))
      ..drawRRect(pot, fill(Colors.white));

    final bagShader = const LinearGradient(
      colors: [AppColors.beanbagLight, AppColors.beanbagDark],
      begin: Alignment.topLeft,
      end: Alignment.bottomRight,
    ).createShader(Offset.zero & size);
    oval(p(0.40, 0.62), 0.46, 0.44, Paint()..shader = bagShader);
    oval(p(0.52, 0.80), 0.72, 0.28, Paint()..shader = bagShader);

    canvas.drawPath(
      limb([p(0.45, 0.70), p(0.62, 0.68), p(0.66, 0.86)]),
      stroke(AppColors.jeans, 0.085),
    );
    oval(p(0.70, 0.885), 0.12, 0.05, fill(Colors.white), 0.05);

    canvas
      ..save()
      ..translate(0.41 * s, 0.55 * s)
      ..rotate(-0.12)
      ..drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromCenter(
            center: Offset.zero,
            width: 0.23 * s,
            height: 0.29 * s,
          ),
          Radius.circular(0.07 * s),
        ),
        fill(AppColors.sweater),
      )
      ..restore();

    canvas.drawPath(
      limb([p(0.34, 0.47), p(0.44, 0.61), p(0.58, 0.55)]),
      stroke(AppColors.sweaterShade, 0.07),
    );

    canvas.drawPath(
      limb([p(0.43, 0.65), p(0.66, 0.57), p(0.80, 0.72)]),
      stroke(AppColors.jeans, 0.09),
    );
    oval(p(0.845, 0.735), 0.13, 0.055, fill(Colors.white), 0.35);
    canvas.drawLine(
      p(0.79, 0.745),
      p(0.895, 0.775),
      stroke(const Color(0xFFD5DCEA), 0.008),
    );

    canvas.drawRect(
      Rect.fromCenter(
        center: p(0.43, 0.395),
        width: 0.06 * s,
        height: 0.07 * s,
      ),
      fill(AppColors.skinShade),
    );
    oval(p(0.425, 0.245), 0.2, 0.15, fill(AppColors.hair));
    oval(p(0.44, 0.305), 0.155, 0.16, fill(AppColors.skin));
    oval(p(0.46, 0.235), 0.15, 0.06, fill(AppColors.hair), 0.2);
    canvas
      ..drawCircle(p(0.37, 0.315), 0.022 * s, fill(AppColors.skinShade))
      ..drawCircle(p(0.43, 0.305), 0.009 * s, fill(AppColors.hair))
      ..drawCircle(p(0.475, 0.305), 0.009 * s, fill(AppColors.hair))
      ..drawArc(
        Rect.fromCenter(
          center: p(0.455, 0.33),
          width: 0.05 * s,
          height: 0.035 * s,
        ),
        0.15 * math.pi,
        0.7 * math.pi,
        false,
        stroke(AppColors.skinShade.withValues(alpha: 0.9), 0.008),
      );

    canvas
      ..save()
      ..translate(0.63 * s, 0.47 * s)
      ..rotate(-0.45)
      ..drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromCenter(
            center: Offset.zero,
            width: 0.22 * s,
            height: 0.15 * s,
          ),
          Radius.circular(0.02 * s),
        ),
        fill(AppColors.device),
      )
      ..drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromCenter(
            center: Offset.zero,
            width: 0.19 * s,
            height: 0.12 * s,
          ),
          Radius.circular(0.012 * s),
        ),
        fill(AppColors.deviceScreen),
      )
      ..restore();

    canvas.drawPath(
      limb([p(0.49, 0.45), p(0.53, 0.56), p(0.61, 0.47)]),
      stroke(AppColors.sweater, 0.07),
    );
    canvas
      ..drawCircle(p(0.585, 0.55), 0.028 * s, fill(AppColors.skin))
      ..drawCircle(p(0.62, 0.465), 0.026 * s, fill(AppColors.skin));
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
