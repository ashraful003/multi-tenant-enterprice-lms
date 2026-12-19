import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/theme/app_palette.dart';

enum SocialProvider { google, microsoft }

class SocialLoginButton extends StatelessWidget {
  const SocialLoginButton({
    super.key,
    required this.provider,
    required this.onPressed,
  });

  final SocialProvider provider;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final label = switch (provider) {
      SocialProvider.google => 'Continue with Google',
      SocialProvider.microsoft => 'Continue with Microsoft',
    };
    return SizedBox(
      height: 46,
      child: Material(
        color: context.colors.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadius.md),
          side: BorderSide(color: context.palette.border),
        ),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onPressed,
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              SocialProviderIcon(provider: provider, size: 22),
              const SizedBox(width: AppSpacing.sm),
              Text(
                label,
                style: context.text.titleSmall?.copyWith(fontSize: 15.5),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class SocialProviderIcon extends StatelessWidget {
  const SocialProviderIcon({super.key, required this.provider, this.size = 24});

  final SocialProvider provider;
  final double size;

  @override
  Widget build(BuildContext context) {
    return SizedBox.square(
      dimension: size,
      child: CustomPaint(
        painter: provider == SocialProvider.google
            ? const GoogleMark()
            : const MicrosoftMark(),
      ),
    );
  }
}

class GoogleMark extends CustomPainter {
  const GoogleMark();

  @override
  void paint(Canvas canvas, Size size) {
    final s = size.shortestSide;
    final stroke = s * 0.2;
    final rect = Rect.fromCircle(
      center: Offset(s / 2, s / 2),
      radius: (s - stroke) / 2,
    );
    Paint arc(Color c) => Paint()
      ..color = c
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke;
    const deg = math.pi / 180;
    canvas
      ..drawArc(rect, -40 * deg, -90 * deg, false, arc(AppColors.googleRed))
      ..drawArc(
        rect,
        -130 * deg,
        -100 * deg,
        false,
        arc(AppColors.googleYellow),
      )
      ..drawArc(rect, 130 * deg, -100 * deg, false, arc(AppColors.googleGreen))
      ..drawArc(rect, 30 * deg, -30 * deg, false, arc(AppColors.googleBlue))
      ..drawRect(
        Rect.fromLTWH(s / 2, s / 2 - stroke / 2, s / 2 - stroke / 4, stroke),
        Paint()..color = AppColors.googleBlue,
      );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class MicrosoftMark extends CustomPainter {
  const MicrosoftMark();

  @override
  void paint(Canvas canvas, Size size) {
    final s = size.shortestSide;
    final gap = s * 0.06;
    final q = (s - gap) / 2;
    for (final (dx, dy, c) in [
      (0.0, 0.0, AppColors.msRed),
      (q + gap, 0.0, AppColors.msGreen),
      (0.0, q + gap, AppColors.msBlue),
      (q + gap, q + gap, AppColors.msYellow),
    ]) {
      canvas.drawRect(Rect.fromLTWH(dx, dy, q, q), Paint()..color = c);
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
