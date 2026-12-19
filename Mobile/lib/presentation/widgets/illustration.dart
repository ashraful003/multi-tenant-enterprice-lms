import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../core/theme/app_palette.dart';

class HeroIllustration extends StatelessWidget {
  const HeroIllustration({
    super.key,
    required this.icon,
    required this.colors,
    this.orbitIcons = const [],
    this.size = 240,
  });

  final IconData icon;
  final List<Color> colors;
  final List<(IconData, Color)> orbitIcons;
  final double size;

  @override
  Widget build(BuildContext context) {
    final soft = context.palette.primarySoft;
    return SizedBox.square(
      dimension: size,
      child: Stack(
        alignment: Alignment.center,
        children: [
          Container(
            width: size,
            height: size,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: soft.withValues(alpha: 0.7),
            ),
          ),
          Container(
            width: size * 0.62,
            height: size * 0.62,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              gradient: LinearGradient(
                colors: colors,
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              boxShadow: [
                BoxShadow(
                  color: colors.last.withValues(alpha: 0.35),
                  blurRadius: 30,
                  offset: const Offset(0, 14),
                ),
              ],
            ),
            child: Icon(icon, color: Colors.white, size: size * 0.3),
          ),
          for (var i = 0; i < orbitIcons.length; i++)
            _orbit(context, i, orbitIcons.length, orbitIcons[i]),
        ],
      ),
    );
  }

  Widget _orbit(BuildContext context, int i, int n, (IconData, Color) item) {
    final angle = -math.pi / 2 + (2 * math.pi / n) * i + math.pi / n;
    final r = size * 0.42;
    final chip = size * 0.2;
    return Transform.translate(
      offset: Offset(math.cos(angle) * r, math.sin(angle) * r),
      child: Container(
        width: chip,
        height: chip,
        decoration: BoxDecoration(
          color: context.colors.surface,
          borderRadius: BorderRadius.circular(chip * 0.3),
          boxShadow: [
            BoxShadow(
              color: context.palette.shadow,
              blurRadius: 14,
              offset: const Offset(0, 6),
            ),
          ],
        ),
        child: Icon(item.$1, color: item.$2, size: chip * 0.5),
      ),
    );
  }
}
