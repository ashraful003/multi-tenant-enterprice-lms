import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/routes/app_routes.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_dimensions.dart';

class HomeHeroBanner extends StatelessWidget {
  const HomeHeroBanner({super.key});

  static const _asset = 'assets/images/home_hero_student.png';
  static const _designWidth = 371.0;
  static const _designHeight = 175.0;
  static const _artWidth = 192.0;

  static const _maxScale = 1.35;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, c) {
        final s = (c.maxWidth / _designWidth).clamp(0.0, _maxScale);
        return Container(
          height: _designHeight * s,
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(AppRadius.lg),
            gradient: const LinearGradient(
              colors: [AppColors.heroStart, AppColors.heroEnd],
            ),
          ),
          child: Stack(
            children: [
              Positioned(
                top: 0,
                right: 0,
                bottom: 0,
                width: _artWidth * s,
                child: ShaderMask(
                  blendMode: BlendMode.dstIn,
                  shaderCallback: (rect) => const LinearGradient(
                    colors: [Colors.transparent, Colors.black],
                    stops: [0, 0.08],
                  ).createShader(rect),
                  child: Image.asset(
                    _asset,
                    fit: BoxFit.cover,
                    alignment: Alignment.centerRight,
                    filterQuality: FilterQuality.high,
                  ),
                ),
              ),
              Padding(
                padding: EdgeInsets.fromLTRB(18 * s, 14 * s, 0, 12 * s),
                child: SizedBox(
                  width: (_designWidth - _artWidth + 8) * s,
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    alignment: Alignment.topLeft,
                    child: _BannerText(scale: s),
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

class _BannerText extends StatelessWidget {
  const _BannerText({required this.scale});

  final double scale;

  @override
  Widget build(BuildContext context) {
    final s = scale;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        Text(
          'A Brighter You',
          style: TextStyle(
            color: AppColors.primary,
            fontSize: 10.5 * s,
            fontWeight: FontWeight.w500,
          ),
        ),
        SizedBox(height: 9 * s),
        Text(
          'Keep Learning\nKeep Growing',
          style: TextStyle(
            color: AppColors.navy,
            fontSize: 20.5 * s,
            fontWeight: FontWeight.w800,
            height: 1.12,
            letterSpacing: -0.3,
          ),
        ),
        SizedBox(height: 7 * s),
        Text(
          'New skills. Better opportunities.\nA brighter tomorrow.',
          style: TextStyle(
            color: AppColors.heroInk,
            fontSize: 12.2 * s,
            height: 1.25,
          ),
        ),
        SizedBox(height: 10 * s),
        SizedBox(
          width: 125 * s,
          height: 29 * s,
          child: FilledButton(
            onPressed: () => context.push(AppRoutes.courses),
            style: FilledButton.styleFrom(
              backgroundColor: AppColors.primary,
              foregroundColor: Colors.white,
              padding: EdgeInsets.symmetric(horizontal: 12 * s),
              minimumSize: Size.zero,
              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(6 * s),
              ),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    'Explore Courses',
                    maxLines: 1,
                    style: TextStyle(
                      fontSize: 11.5 * s,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ),
                Icon(Icons.arrow_forward_rounded, size: 15 * s),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
