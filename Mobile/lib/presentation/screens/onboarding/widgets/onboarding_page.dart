import 'package:flutter/material.dart';

import '../../../../core/constants/app_strings.dart';
import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/theme/app_palette.dart';
import '../../../widgets/handwritten.dart';
import 'learner_illustration.dart';

class OnboardingFeature {
  const OnboardingFeature(this.icon, this.color, this.labelKey);
  final IconData icon;
  final Color color;

  final String labelKey;
}

class OnboardingData {
  const OnboardingData({
    required this.titleKey,
    required this.descKey,
    required this.features,
  });

  final String titleKey;
  final String descKey;
  final List<OnboardingFeature> features;
}

class OnboardingPage extends StatelessWidget {
  const OnboardingPage({super.key, required this.data, required this.strings});

  final OnboardingData data;
  final AppStrings strings;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, c) {
        final compact = c.maxHeight < 520;
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              strings.get(data.titleKey),
              style: context.text.headlineMedium?.copyWith(
                fontSize: compact ? 26 : 31,
                height: 1.18,
                fontWeight: FontWeight.w800,
              ),
            ),
            const SizedBox(height: AppSpacing.sm),
            Text(
              strings.get(data.descKey),
              style: context.text.bodyLarge?.copyWith(fontSize: 16.5),
            ),
            const SizedBox(height: AppSpacing.md),
            Expanded(
              child: _Scene(data: data, strings: strings),
            ),
          ],
        );
      },
    );
  }
}

class _Scene extends StatelessWidget {
  const _Scene({required this.data, required this.strings});

  final OnboardingData data;
  final AppStrings strings;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, c) {
        final w = c.maxWidth;
        final h = c.maxHeight;
        final art = (w * 0.74).clamp(0.0, h * 0.98);
        final cardWidth = (w * 0.45).clamp(140.0, 200.0);
        final cardGap = (h * 0.025).clamp(4.0, 12.0);

        return Stack(
          clipBehavior: Clip.none,
          children: [
            Positioned(
              right: -w * 0.1,
              top: h * 0.05,
              child: Container(
                width: w * 0.55,
                height: w * 0.55,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: context.palette.primarySoft.withValues(alpha: 0.5),
                ),
              ),
            ),
            Positioned(
              left: 0,
              bottom: 0,
              width: art,
              height: art,
              child: const LearnerIllustration(),
            ),
            if (h > 260)
              Positioned(
                left: 0,
                top: h * 0.08,
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: const [
                    HandwrittenNote('Learn\nAnytime\nAnywhere'),
                    SizedBox(width: 2),
                    CurvedArrow(size: 30),
                  ],
                ),
              ),
            Positioned(
              right: 0,
              top: 0,
              bottom: h * 0.12,
              width: cardWidth,
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  for (var i = 0; i < data.features.length; i++) ...[
                    if (i > 0) SizedBox(height: cardGap),
                    Flexible(
                      child: _FeatureCard(
                        feature: data.features[i],
                        label: strings.get(data.features[i].labelKey),
                      ),
                    ),
                  ],
                ],
              ),
            ),
            Positioned(
              right: AppSpacing.xs,
              bottom: 0,
              child: const HandwrittenNote(
                'A\nSmarter You',
                underline: true,
                angle: -0.12,
              ),
            ),
          ],
        );
      },
    );
  }
}

class _FeatureCard extends StatelessWidget {
  const _FeatureCard({required this.feature, required this.label});

  final OnboardingFeature feature;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Container(
      constraints: const BoxConstraints(maxHeight: 64),
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      decoration: BoxDecoration(
        color: context.colors.surface,
        borderRadius: BorderRadius.circular(AppRadius.md),
        boxShadow: [
          BoxShadow(
            color: context.palette.shadow,
            blurRadius: 16,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Row(
        children: [
          Container(
            width: 34,
            height: 34,
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: [feature.color.withValues(alpha: 0.85), feature.color],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(AppRadius.sm + 2),
            ),
            child: Icon(feature.icon, color: Colors.white, size: 20),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              label,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: context.text.labelMedium?.copyWith(
                fontWeight: FontWeight.w500,
                height: 1.25,
                color: context.palette.textPrimary,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
