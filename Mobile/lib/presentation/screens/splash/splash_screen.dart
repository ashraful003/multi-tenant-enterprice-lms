import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_constants.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_dimensions.dart';
import '../../../core/widgets/state_views.dart';
import '../../controllers/app_start_controller.dart';
import 'widgets/splash_landscape.dart';
import 'widgets/splash_logo.dart';

class SplashScreen extends ConsumerWidget {
  const SplashScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    ref.listen(appStartProvider, (_, next) {
      final route = next.value;
      if (route != null) context.go(route);
    });
    final start = ref.watch(appStartProvider);

    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.dark,
      child: Scaffold(
        backgroundColor: AppColors.splashTop,
        body: DecoratedBox(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
              colors: [AppColors.splashTop, AppColors.splashBottom],
            ),
          ),
          child: SafeArea(
            child: start.hasError
                ? ErrorView(
                    error: start.error!,
                    onRetry: () => ref.invalidate(appStartProvider),
                  )
                : const _SplashContent(),
          ),
        ),
      ),
    );
  }
}

class _SplashContent extends StatelessWidget {
  const _SplashContent();

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, c) {
        final unit = (c.maxHeight / 800).clamp(0.75, 1.2);
        final contentWidth = c.maxWidth.clamp(0.0, 560.0);

        return Center(
          child: SizedBox(
            width: contentWidth,
            child: Column(
              children: [
                Align(
                  alignment: Alignment.topRight,
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(
                      0,
                      AppSpacing.lg,
                      AppSpacing.xl,
                      0,
                    ),
                    child: _WordStack(unit: unit),
                  ),
                ),
                const Spacer(),
                _BrandBlock(unit: unit),
                SizedBox(height: 28 * unit),
                _Motto(unit: unit),
                const Expanded(flex: 4, child: SplashLandscape()),
                SizedBox(height: AppSpacing.md * unit),
                Text(
                  AppConstants.splashFooter,
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    color: AppColors.splashMuted,
                    fontSize: 13 * unit,
                    height: 1.6,
                    letterSpacing: 1.6,
                  ),
                ),
                SizedBox(height: AppSpacing.xl * unit),
                const _LoadingBar(),
                SizedBox(height: AppSpacing.xl * unit),
              ],
            ),
          ),
        );
      },
    );
  }
}

class _WordStack extends StatelessWidget {
  const _WordStack({required this.unit});
  final double unit;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        for (final word in AppConstants.splashWords)
          Text(
            word,
            style: TextStyle(
              color: AppColors.splashMuted,
              fontSize: 13 * unit,
              height: 1.45,
              letterSpacing: 0.4,
            ),
          ),
        SizedBox(height: 8 * unit),
        const _AccentLine(width: 24),
      ],
    );
  }
}

class _BrandBlock extends StatelessWidget {
  const _BrandBlock({required this.unit});
  final double unit;

  @override
  Widget build(BuildContext context) {
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: 1),
      duration: const Duration(milliseconds: 800),
      curve: Curves.easeOutCubic,
      builder: (_, t, child) => Opacity(
        opacity: t,
        child: Transform.translate(
          offset: Offset(0, 16 * (1 - t)),
          child: child,
        ),
      ),
      child: Column(
        children: [
          SplashLogoMark(height: 118 * unit),
          SizedBox(height: 22 * unit),
          Text(
            AppConstants.appName,
            style: TextStyle(
              color: AppColors.navy,
              fontSize: 44 * unit,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.8,
              height: 1.0,
            ),
          ),
          SizedBox(height: 8 * unit),
          Text(
            AppConstants.appSlogan,
            style: TextStyle(
              color: AppColors.splashMuted,
              fontSize: 17 * unit,
              letterSpacing: 0.3,
            ),
          ),
        ],
      ),
    );
  }
}

class _Motto extends StatelessWidget {
  const _Motto({required this.unit});
  final double unit;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Text(
          AppConstants.splashMotto,
          textAlign: TextAlign.center,
          style: TextStyle(
            color: AppColors.splashMuted,
            fontSize: 11 * unit,
            height: 1.9,
            letterSpacing: 4.5,
          ),
        ),
        SizedBox(height: 12 * unit),
        const _AccentLine(width: 26),
      ],
    );
  }
}

class _AccentLine extends StatelessWidget {
  const _AccentLine({required this.width});
  final double width;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: width,
      height: 2,
      decoration: BoxDecoration(
        color: AppColors.splashAccent,
        borderRadius: BorderRadius.circular(AppRadius.pill),
      ),
    );
  }
}

class _LoadingBar extends StatelessWidget {
  const _LoadingBar();

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        SizedBox(
          width: 190,
          height: 6,
          child: ClipRRect(
            borderRadius: BorderRadius.circular(AppRadius.pill),
            child: TweenAnimationBuilder<double>(
              tween: Tween(begin: 0.05, end: 1),
              duration: AppConstants.splashDelay,
              curve: Curves.easeInOut,
              builder: (_, v, _) => LinearProgressIndicator(
                value: v,
                minHeight: 6,
                color: AppColors.splashAccent,
                backgroundColor: AppColors.mistFar,
              ),
            ),
          ),
        ),
        const SizedBox(height: AppSpacing.sm),
        const Text(
          'Loading...',
          style: TextStyle(color: AppColors.splashMuted, fontSize: 13),
        ),
      ],
    );
  }
}
