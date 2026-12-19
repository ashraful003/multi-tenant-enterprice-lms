import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';

class HandwrittenNote extends StatelessWidget {
  const HandwrittenNote(
    this.text, {
    super.key,
    this.fontSize = 13,
    this.underline = false,
    this.angle = -0.08,
  });

  final String text;
  final double fontSize;
  final bool underline;
  final double angle;

  @override
  Widget build(BuildContext context) {
    final style = TextStyle(
      fontFamily: 'cursive',
      fontStyle: FontStyle.italic,
      fontSize: fontSize,
      height: 1.25,
      color: AppColors.handwriting,
    );
    return Transform.rotate(
      angle: angle,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(text, style: style),
          if (underline)
            CustomPaint(
              size: Size(fontSize * 5, fontSize * 0.6),
              painter: _SquigglePainter(),
            ),
        ],
      ),
    );
  }
}

class _SquigglePainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    canvas.drawPath(
      Path()
        ..moveTo(0, size.height * 0.8)
        ..quadraticBezierTo(
          size.width * 0.5,
          size.height * 0.1,
          size.width,
          size.height * 0.3,
        ),
      Paint()
        ..color = AppColors.handwriting
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.4
        ..strokeCap = StrokeCap.round,
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class CurvedArrow extends StatelessWidget {
  const CurvedArrow({super.key, this.size = 36});

  final double size;

  @override
  Widget build(BuildContext context) {
    return CustomPaint(size: Size.square(size), painter: _ArrowPainter());
  }
}

class _ArrowPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    final paint = Paint()
      ..color = AppColors.handwriting
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.4
      ..strokeCap = StrokeCap.round;
    canvas
      ..drawPath(
        Path()
          ..moveTo(w * 0.1, h * 0.05)
          ..quadraticBezierTo(w * 0.05, h * 0.75, w * 0.9, h * 0.7),
        paint,
      )
      ..drawLine(Offset(w * 0.9, h * 0.7), Offset(w * 0.68, h * 0.52), paint)
      ..drawLine(Offset(w * 0.9, h * 0.7), Offset(w * 0.66, h * 0.86), paint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
