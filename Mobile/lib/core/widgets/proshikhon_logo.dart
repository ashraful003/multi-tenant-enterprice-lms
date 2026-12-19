import 'package:flutter/material.dart';

import '../constants/app_constants.dart';
import '../theme/app_colors.dart';
import '../theme/app_palette.dart';

class LogoMark extends StatelessWidget {
  const LogoMark({super.key, this.size = 40});

  final double size;

  @override
  Widget build(BuildContext context) {
    return SizedBox.square(
      dimension: size,
      child: const CustomPaint(painter: _LogoPainter()),
    );
  }
}

class _LogoPainter extends CustomPainter {
  const _LogoPainter();

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    Offset p(double x, double y) => Offset(x * w, y * h);

    final leftPage = Path()
      ..moveTo(p(0.02, 0.34).dx, p(0.02, 0.34).dy)
      ..quadraticBezierTo(
        p(0.26, 0.40).dx,
        p(0.26, 0.40).dy,
        p(0.48, 0.56).dx,
        p(0.48, 0.56).dy,
      )
      ..lineTo(p(0.48, 1.0).dx, p(0.48, 1.0).dy)
      ..quadraticBezierTo(
        p(0.26, 0.84).dx,
        p(0.26, 0.84).dy,
        p(0.02, 0.80).dx,
        p(0.02, 0.80).dy,
      )
      ..close();

    final rightPage = Path()
      ..moveTo(p(0.98, 0.34).dx, p(0.98, 0.34).dy)
      ..quadraticBezierTo(
        p(0.74, 0.40).dx,
        p(0.74, 0.40).dy,
        p(0.52, 0.56).dx,
        p(0.52, 0.56).dy,
      )
      ..lineTo(p(0.52, 1.0).dx, p(0.52, 1.0).dy)
      ..quadraticBezierTo(
        p(0.74, 0.84).dx,
        p(0.74, 0.84).dy,
        p(0.98, 0.80).dx,
        p(0.98, 0.80).dy,
      )
      ..close();

    final rect = Offset.zero & size;
    canvas.drawPath(
      leftPage,
      Paint()
        ..shader = const LinearGradient(
          colors: [Color(0xFF1D8CF8), Color(0xFF1466E8)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ).createShader(rect),
    );
    canvas.drawPath(
      rightPage,
      Paint()
        ..shader = const LinearGradient(
          colors: [Color(0xFF22C3E6), Color(0xFF1BAF8E)],
          begin: Alignment.topRight,
          end: Alignment.bottomLeft,
        ).createShader(rect),
    );

    final arms = Path()
      ..moveTo(p(0.16, 0.14).dx, p(0.16, 0.14).dy)
      ..quadraticBezierTo(
        p(0.38, 0.30).dx,
        p(0.38, 0.30).dy,
        p(0.5, 0.66).dx,
        p(0.5, 0.66).dy,
      )
      ..quadraticBezierTo(
        p(0.62, 0.30).dx,
        p(0.62, 0.30).dy,
        p(0.84, 0.14).dx,
        p(0.84, 0.14).dy,
      );
    canvas.drawPath(
      arms,
      Paint()
        ..color = AppColors.accent
        ..style = PaintingStyle.stroke
        ..strokeWidth = w * 0.11
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round,
    );
    canvas.drawCircle(
      p(0.5, 0.13),
      w * 0.1,
      Paint()..color = AppColors.primary,
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class ProshikhonLogo extends StatelessWidget {
  const ProshikhonLogo({
    super.key,
    this.markSize = 40,
    this.showTagline = true,
    this.vertical = false,
    this.nameColor,
  });

  final double markSize;

  final Color? nameColor;
  final bool showTagline;
  final bool vertical;

  @override
  Widget build(BuildContext context) {
    final nameStyle = context.text.titleLarge?.copyWith(
      fontSize: markSize * (vertical ? 0.62 : 0.6),
      fontWeight: FontWeight.w800,
      letterSpacing: -0.5,
      height: 1.05,
      color: nameColor ?? (context.isDark ? Colors.white : AppColors.navy),
    );
    final taglineStyle = context.text.labelSmall?.copyWith(
      fontSize: markSize * 0.26,
      color: context.palette.textSecondary,
      letterSpacing: 0.3,
    );

    final words = Column(
      crossAxisAlignment: vertical
          ? CrossAxisAlignment.center
          : CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(AppConstants.appName, style: nameStyle),
        if (showTagline) Text(AppConstants.appTagline, style: taglineStyle),
      ],
    );

    if (vertical) {
      return Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          LogoMark(size: markSize * 1.6),
          SizedBox(height: markSize * 0.35),
          words,
        ],
      );
    }
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        LogoMark(size: markSize),
        SizedBox(width: markSize * 0.22),
        Flexible(child: words),
      ],
    );
  }
}
