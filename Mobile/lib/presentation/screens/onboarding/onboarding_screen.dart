import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/routes/app_routes.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_dimensions.dart';
import '../../../core/theme/app_palette.dart';
import '../../../core/utils/responsive.dart';
import '../../../core/widgets/app_button.dart';
import '../../../core/widgets/proshikhon_logo.dart';
import '../../../domain/entities/app_settings.dart';
import '../../controllers/settings_controller.dart';
import '../../providers/usecase_providers.dart';
import '../settings/widgets/preference_sheets.dart';
import 'widgets/onboarding_page.dart';

class OnboardingScreen extends ConsumerStatefulWidget {
  const OnboardingScreen({super.key});

  @override
  ConsumerState<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends ConsumerState<OnboardingScreen> {
  final _controller = PageController();
  Timer? _autoPlay;
  int _page = 0;

  static const _pages = [
    OnboardingData(
      titleKey: 'onb1Title',
      descKey: 'onb1Desc',
      features: [
        OnboardingFeature(
          Icons.play_arrow_rounded,
          AppColors.secondary,
          'cardWatch',
        ),
        OnboardingFeature(
          Icons.assignment_rounded,
          AppColors.purple,
          'cardAssess',
        ),
        OnboardingFeature(
          Icons.workspace_premium_rounded,
          AppColors.warning,
          'cardCertify',
        ),
        OnboardingFeature(
          Icons.bar_chart_rounded,
          AppColors.primary,
          'cardTrack',
        ),
      ],
    ),
    OnboardingData(
      titleKey: 'onb2Title',
      descKey: 'onb2Desc',
      features: [
        OnboardingFeature(Icons.computer_rounded, AppColors.primary, 'cardIt'),
        OnboardingFeature(
          Icons.palette_rounded,
          AppColors.purple,
          'cardDesign',
        ),
        OnboardingFeature(
          Icons.campaign_rounded,
          AppColors.orange,
          'cardMarketing',
        ),
        OnboardingFeature(
          Icons.trending_up_rounded,
          AppColors.secondary,
          'cardCareer',
        ),
      ],
    ),
    OnboardingData(
      titleKey: 'onb3Title',
      descKey: 'onb3Desc',
      features: [
        OnboardingFeature(
          Icons.record_voice_over_rounded,
          AppColors.primary,
          'cardExperts',
        ),
        OnboardingFeature(
          Icons.format_list_numbered_rounded,
          AppColors.secondary,
          'cardSteps',
        ),
        OnboardingFeature(Icons.quiz_rounded, AppColors.purple, 'cardChecks'),
        OnboardingFeature(
          Icons.download_for_offline_rounded,
          AppColors.orange,
          'cardOffline',
        ),
      ],
    ),
    OnboardingData(
      titleKey: 'onb4Title',
      descKey: 'onb4Desc',
      features: [
        OnboardingFeature(
          Icons.replay_rounded,
          AppColors.secondary,
          'cardResume',
        ),
        OnboardingFeature(
          Icons.insights_rounded,
          AppColors.primary,
          'cardReports',
        ),
        OnboardingFeature(Icons.star_rounded, AppColors.warning, 'cardScores'),
        OnboardingFeature(
          Icons.workspace_premium_rounded,
          AppColors.purple,
          'cardBadges',
        ),
      ],
    ),
  ];

  @override
  void initState() {
    super.initState();
    _startAutoPlay();
  }

  void _startAutoPlay() {
    _autoPlay?.cancel();
    _autoPlay = Timer.periodic(const Duration(seconds: 5), (_) {
      if (!_controller.hasClients) return;
      final next = (_page + 1) % _pages.length;
      _controller.animateToPage(
        next,
        duration: AppDurations.slow,
        curve: Curves.easeInOutCubic,
      );
    });
  }

  Future<void> _finish(String route) async {
    _autoPlay?.cancel();
    await ref.read(completeOnboardingProvider)();
    if (mounted) context.go(route);
  }

  @override
  void dispose() {
    _autoPlay?.cancel();
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = ref.watch(stringsProvider);
    final small = context.responsive.isSmallPhone;

    return Scaffold(
      body: DecoratedBox(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [
              context.colors.surface,
              Theme.of(context).scaffoldBackgroundColor,
            ],
          ),
        ),
        child: SafeArea(
          child: Column(
            children: [
              const SizedBox(height: AppSpacing.sm),
              _Padded(
                small: small,
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    ProshikhonLogo(markSize: small ? 36 : 44),
                    const Spacer(),
                    TextButton(
                      onPressed: () => _finish(AppRoutes.login),
                      child: Text(t.skip, style: const TextStyle(fontSize: 16)),
                    ),
                  ],
                ),
              ),
              SizedBox(height: small ? AppSpacing.md : AppSpacing.xl),
              Expanded(
                child: NotificationListener<ScrollStartNotification>(
                  onNotification: (n) {
                    if (n.dragDetails != null) _startAutoPlay();
                    return false;
                  },
                  child: PageView.builder(
                    controller: _controller,
                    itemCount: _pages.length,
                    onPageChanged: (i) => setState(() => _page = i),
                    itemBuilder: (_, i) => _Padded(
                      small: small,
                      child: OnboardingPage(data: _pages[i], strings: t),
                    ),
                  ),
                ),
              ),
              const SizedBox(height: AppSpacing.md),
              _Dots(count: _pages.length, index: _page),
              SizedBox(height: small ? AppSpacing.md : AppSpacing.lg),
              _Padded(
                small: small,
                child: Column(
                  children: [
                    AppButton.cta(
                      label: t.getStarted,
                      onPressed: () => _finish(AppRoutes.register),
                    ),
                    const SizedBox(height: AppSpacing.sm),
                    AppButton(
                      label: t.haveAccount,
                      variant: AppButtonVariant.outline,
                      onPressed: () => _finish(AppRoutes.login),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: AppSpacing.xs),
              const _LanguageButton(),
              const SizedBox(height: AppSpacing.xs),
            ],
          ),
        ),
      ),
    );
  }
}

class _Padded extends StatelessWidget {
  const _Padded({required this.small, required this.child});

  final bool small;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 560),
        child: Padding(
          padding: EdgeInsets.symmetric(
            horizontal: small ? AppSpacing.md : AppSpacing.xl,
          ),
          child: child,
        ),
      ),
    );
  }
}

class _Dots extends StatelessWidget {
  const _Dots({required this.count, required this.index});
  final int count;
  final int index;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: 'Page ${index + 1} of $count',
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          for (var i = 0; i < count; i++)
            AnimatedContainer(
              duration: AppDurations.medium,
              margin: const EdgeInsets.symmetric(horizontal: 4),
              width: i == index ? 22 : 12,
              height: 8,
              decoration: BoxDecoration(
                color: i == index
                    ? context.colors.primary
                    : context.palette.border,
                borderRadius: BorderRadius.circular(AppRadius.pill),
              ),
            ),
        ],
      ),
    );
  }
}

class _LanguageButton extends ConsumerWidget {
  const _LanguageButton();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final language = ref.watch(
      settingsControllerProvider.select((s) => s.language),
    );
    final color = context.palette.textPrimary;
    return TextButton(
      onPressed: () => showLanguageSheet(context, ref),
      style: TextButton.styleFrom(foregroundColor: color),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.language_rounded, size: 22, color: color),
          const SizedBox(width: AppSpacing.xs),
          Text(
            language.label,
            style: context.text.titleSmall?.copyWith(fontSize: 16),
          ),
          const SizedBox(width: 4),
          Icon(Icons.keyboard_arrow_down_rounded, color: color),
        ],
      ),
    );
  }
}
