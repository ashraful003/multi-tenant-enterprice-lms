import 'dart:typed_data';

import 'package:flutter/material.dart';

import '../../core/utils/formatters.dart';

class UserAvatar extends StatelessWidget {
  const UserAvatar({
    super.key,
    required this.name,
    this.colorIndex = 0,
    this.size = 44,
    this.ring = false,
    this.imageAsset,
    this.photo,
  });

  final String name;

  final String? imageAsset;

  final Uint8List? photo;
  final int colorIndex;
  final double size;
  final bool ring;

  static const List<List<Color>> _gradients = [
    [Color(0xFF3B82F6), Color(0xFF1D4ED8)],
    [Color(0xFF14B8A6), Color(0xFF0F766E)],
    [Color(0xFF8B5CF6), Color(0xFF6D28D9)],
    [Color(0xFFF97316), Color(0xFFC2410C)],
    [Color(0xFFEC4899), Color(0xFFBE185D)],
    [Color(0xFF22C55E), Color(0xFF15803D)],
  ];

  @override
  Widget build(BuildContext context) {
    final colors = _gradients[colorIndex.abs() % _gradients.length];
    return Container(
      width: size,
      height: size,
      padding: ring ? EdgeInsets.all(size * 0.04) : EdgeInsets.zero,
      decoration: ring
          ? BoxDecoration(
              shape: BoxShape.circle,
              border: Border.all(color: Colors.white, width: size * 0.04),
              boxShadow: const [
                BoxShadow(color: Color(0x22000000), blurRadius: 12),
              ],
            )
          : null,
      child: photo != null
          ? ClipOval(
              child: Image.memory(
                photo!,
                width: size,
                height: size,
                fit: BoxFit.cover,
                gaplessPlayback: true,
                filterQuality: FilterQuality.medium,
              ),
            )
          : imageAsset != null
          ? ClipOval(
              child: Transform.scale(
                scale: 1.12,
                child: Image.asset(
                  imageAsset!,
                  width: size,
                  height: size,
                  fit: BoxFit.cover,
                  filterQuality: FilterQuality.high,
                ),
              ),
            )
          : DecoratedBox(
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                gradient: LinearGradient(
                  colors: colors,
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
              ),
              child: Center(
                child: Text(
                  Formatters.initials(name),
                  style: TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.w700,
                    fontSize: size * 0.36,
                  ),
                ),
              ),
            ),
    );
  }
}
