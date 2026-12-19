import 'package:flutter/material.dart';

import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/state_views.dart';

class HomeSkeleton extends StatelessWidget {
  const HomeSkeleton({super.key});

  @override
  Widget build(BuildContext context) {
    return ResponsiveCenter(
      child: ListView(
        physics: const NeverScrollableScrollPhysics(),
        children: const [
          SizedBox(height: AppSpacing.md),
          Row(
            children: [
              SkeletonBox(width: 150, height: 36),
              Spacer(),
              SkeletonBox(width: 40, height: 40, radius: 20),
            ],
          ),
          SizedBox(height: AppSpacing.xl),
          SkeletonBox(width: 240, height: 26),
          SizedBox(height: AppSpacing.xs),
          SkeletonBox(width: 180, height: 16),
          SizedBox(height: AppSpacing.md),
          SkeletonBox(height: 52, radius: AppRadius.md),
          SizedBox(height: AppSpacing.lg),
          SkeletonBox(height: 190, radius: AppRadius.xl),
          SizedBox(height: AppSpacing.xl),
          SkeletonBox(width: 160, height: 22),
          SizedBox(height: AppSpacing.sm),
          SkeletonBox(height: 110, radius: AppRadius.lg),
          SizedBox(height: AppSpacing.sm),
          SkeletonBox(height: 110, radius: AppRadius.lg),
        ],
      ),
    );
  }
}
