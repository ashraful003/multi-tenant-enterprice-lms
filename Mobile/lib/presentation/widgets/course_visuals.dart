import 'package:flutter/material.dart';

import '../../core/theme/app_dimensions.dart';

class CourseArt {
  const CourseArt(this.colors, this.icon, this.label);
  final List<Color> colors;
  final IconData icon;
  final String label;
}

class CourseVisuals {
  CourseVisuals._();

  static const Map<String, CourseArt> _art = {
    'flutter': CourseArt(
      [Color(0xFF1E88E5), Color(0xFF0D47A1)],
      Icons.flutter_dash,
      'FLUTTER',
    ),
    'android': CourseArt(
      [Color(0xFF34A853), Color(0xFF0F7B3F)],
      Icons.android_rounded,
      'KOTLIN',
    ),
    'react': CourseArt(
      [Color(0xFF14B8D4), Color(0xFF0B4F8A)],
      Icons.hub_rounded,
      'REACT',
    ),
    'html': CourseArt(
      [Color(0xFFF97316), Color(0xFFC2410C)],
      Icons.html_rounded,
      'HTML · CSS',
    ),
    'python': CourseArt(
      [Color(0xFF3776AB), Color(0xFFF2C94C)],
      Icons.terminal_rounded,
      'PYTHON',
    ),
    'dsa': CourseArt(
      [Color(0xFF6D28D9), Color(0xFF312E81)],
      Icons.account_tree_rounded,
      'ALGORITHMS',
    ),
    'sql': CourseArt(
      [Color(0xFFF59E0B), Color(0xFFB45309)],
      Icons.storage_rounded,
      'SQL',
    ),
    'figma': CourseArt(
      [Color(0xFFEC4899), Color(0xFF7C3AED)],
      Icons.draw_rounded,
      'UI / UX',
    ),
    'marketing': CourseArt(
      [Color(0xFFFB923C), Color(0xFFE11D48)],
      Icons.campaign_rounded,
      'MARKETING',
    ),
    'security': CourseArt(
      [Color(0xFF0F172A), Color(0xFF2563EB)],
      Icons.shield_rounded,
      'SECURITY',
    ),
    'aws': CourseArt(
      [Color(0xFF0891B2), Color(0xFF1E3A8A)],
      Icons.cloud_rounded,
      'AWS CLOUD',
    ),
    'communication': CourseArt(
      [Color(0xFF14B8A6), Color(0xFF0E7490)],
      Icons.forum_rounded,
      'SOFT SKILLS',
    ),
    'fire_safety': CourseArt(
      [Color(0xFFEF4444), Color(0xFF9A1B1B)],
      Icons.local_fire_department_rounded,
      'SAFETY FIRST',
    ),
    'networking': CourseArt(
      [Color(0xFF2563EB), Color(0xFF1E293B)],
      Icons.lan_rounded,
      'NETWORKING',
    ),
  };

  static const CourseArt _fallback = CourseArt(
    [Color(0xFF1E73FF), Color(0xFF0A4BD1)],
    Icons.school_rounded,
    'PROSHIKHON',
  );

  static CourseArt artFor(String key) => _art[key] ?? _fallback;

  static const Map<String, IconData> _categoryIcons = {
    'it': Icons.computer_rounded,
    'mobile': Icons.phone_iphone_rounded,
    'web': Icons.language_rounded,
    'code': Icons.code_rounded,
    'database': Icons.storage_rounded,
    'design': Icons.palette_rounded,
    'marketing': Icons.campaign_rounded,
    'security': Icons.security_rounded,
    'cloud': Icons.cloud_queue_rounded,
    'career': Icons.trending_up_rounded,
  };

  static IconData categoryIcon(String key) =>
      _categoryIcons[key] ?? Icons.category_rounded;
}

class CourseThumbnail extends StatelessWidget {
  const CourseThumbnail({
    super.key,
    required this.image,
    this.radius = AppRadius.md,
    this.showLabel = true,
    this.iconScale = 0.36,
    this.overlay,
  });

  final String image;
  final double radius;
  final bool showLabel;
  final double iconScale;
  final Widget? overlay;

  @override
  Widget build(BuildContext context) {
    final art = CourseVisuals.artFor(image);
    return ClipRRect(
      borderRadius: BorderRadius.circular(radius),
      child: LayoutBuilder(
        builder: (context, c) {
          final shortest = c.biggest.shortestSide.isFinite
              ? c.biggest.shortestSide
              : 120.0;
          return Stack(
            fit: StackFit.expand,
            children: [
              if (image.startsWith('assets/'))
                Image.asset(image, fit: BoxFit.cover)
              else ...[
                DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: art.colors,
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                    ),
                  ),
                ),
                Positioned(
                  right: -shortest * 0.25,
                  top: -shortest * 0.3,
                  child: _Circle(size: shortest * 0.9, opacity: 0.12),
                ),
                Positioned(
                  left: -shortest * 0.2,
                  bottom: -shortest * 0.35,
                  child: _Circle(size: shortest * 0.8, opacity: 0.08),
                ),
                Center(
                  child: Icon(
                    art.icon,
                    size: shortest * iconScale * 1.6,
                    color: Colors.white.withValues(alpha: 0.95),
                  ),
                ),
                if (showLabel && shortest > 90)
                  Positioned(
                    left: 12,
                    top: 10,
                    child: Text(
                      art.label,
                      style: TextStyle(
                        color: Colors.white.withValues(alpha: 0.85),
                        fontSize: 10,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 1.4,
                      ),
                    ),
                  ),
              ],
              ?overlay,
            ],
          );
        },
      ),
    );
  }
}

class _Circle extends StatelessWidget {
  const _Circle({required this.size, required this.opacity});
  final double size;
  final double opacity;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        color: Colors.white.withValues(alpha: opacity),
      ),
    );
  }
}
