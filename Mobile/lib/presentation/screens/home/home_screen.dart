import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/routes/app_routes.dart';
import '../../../core/theme/app_dimensions.dart';
import '../../../core/theme/app_palette.dart';
import '../../../core/utils/responsive.dart';
import '../../../core/widgets/app_card.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/state_views.dart';
import '../../../domain/entities/learning_summary.dart';
import '../../controllers/bookmark_controller.dart';
import '../../controllers/notifications_controller.dart';
import '../../providers/course_providers.dart';
import '../../providers/learning_providers.dart';
import 'widgets/continue_learning_card.dart';
import 'widgets/home_header.dart';
import 'widgets/home_hero_banner.dart';
import 'widgets/home_skeleton.dart';
import 'widgets/progress_overview.dart';
import 'widgets/quick_actions.dart';
import 'widgets/recommended_course_card.dart';

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  Future<void> _refresh(WidgetRef ref) async {
    ref
      ..invalidate(coursesProvider)
      ..invalidate(categoriesProvider)
      ..invalidate(learningSummaryProvider)
      ..invalidate(notificationsControllerProvider)
      ..invalidate(bookmarkControllerProvider);
    await ref.read(dashboardProvider.future);
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final dashboard = ref.watch(dashboardProvider);
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: RefreshIndicator(
          onRefresh: () => _refresh(ref),
          child: dashboard.when(
            skipLoadingOnRefresh: true,
            skipLoadingOnReload: true,
            loading: () => const HomeSkeleton(),
            error: (e, _) => ErrorView(
              error: e,
              onRetry: () => ref.invalidate(dashboardProvider),
            ),
            data: (data) => _HomeContent(data: data),
          ),
        ),
      ),
    );
  }
}

class _HomeContent extends StatelessWidget {
  const _HomeContent({required this.data});

  final DashboardData data;

  @override
  Widget build(BuildContext context) {
    const sectionGap = SizedBox(height: AppSpacing.xl);
    const titleGap = SizedBox(height: AppSpacing.sm);
    final resume = data.continueLearning.isEmpty
        ? null
        : data.continueLearning.first;

    Widget section(String title, String action, VoidCallback onAction) =>
        SectionHeader(
          title: title,
          actionLabel: action,
          onAction: onAction,
          showArrow: false,
        );

    return CustomScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      slivers: [
        SliverResponsivePadding(
          top: AppSpacing.xs,
          bottom: AppSpacing.xxl,
          sliver: SliverList.list(
            children: [
              const HomeHeader(),
              const SizedBox(height: AppSpacing.md),
              const HomeHeroBanner(),
              const SizedBox(height: AppSpacing.lg),
              const QuickActions(),
              sectionGap,
              section(
                'Continue Learning',
                'View All',
                () => context.go(AppRoutes.learning),
              ),
              titleGap,
              resume == null
                  ? const _StartLearningCard()
                  : ContinueLearningCard(item: resume),
              sectionGap,
              section(
                'My Progress',
                'View Details',
                () => data.continueLearning.isEmpty
                    ? context.go(AppRoutes.learning)
                    : context.push(
                        AppRoutes.courseProgress(
                          data.continueLearning.first.course.id,
                        ),
                      ),
              ),
              titleGap,
              ProgressOverview(summary: data.summary),
              if (data.recommended.isNotEmpty) ...[
                sectionGap,
                section(
                  'Recommended for You',
                  'View All',
                  () => context.push(AppRoutes.courses),
                ),
                titleGap,
                _RecommendedRow(data: data),
              ],
            ],
          ),
        ),
      ],
    );
  }
}

class _RecommendedRow extends StatelessWidget {
  const _RecommendedRow({required this.data});

  final DashboardData data;

  @override
  Widget build(BuildContext context) {
    final r = context.responsive;
    return LayoutBuilder(
      builder: (context, c) {
        final perView = r.value(phone: 1.7, tablet: 3.0, largeTablet: 4.0);
        final width = (c.maxWidth - AppSpacing.sm * (perView - 1)) / perView;
        return SizedBox(
          height:
              RecommendedCourseCard.thumbSize +
              RecommendedCourseCard.padding * 2 +
              2,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            clipBehavior: Clip.none,
            itemCount: data.recommended.length,
            separatorBuilder: (_, _) => const SizedBox(width: AppSpacing.sm),
            itemBuilder: (_, i) => RecommendedCourseCard(
              course: data.recommended[i],
              width: width,
            ),
          ),
        );
      },
    );
  }
}

class _StartLearningCard extends StatelessWidget {
  const _StartLearningCard();

  @override
  Widget build(BuildContext context) {
    return AppCard(
      onTap: () => context.push(AppRoutes.courses),
      child: Row(
        children: [
          IconBadge(
            icon: Icons.play_circle_outline_rounded,
            color: context.colors.primary,
            size: 52,
          ),
          const SizedBox(width: AppSpacing.md),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Start your first course', style: context.text.titleSmall),
                const SizedBox(height: 2),
                Text(
                  'Pick a course and your progress will appear here.',
                  style: context.text.bodySmall,
                ),
              ],
            ),
          ),
          Icon(
            Icons.chevron_right_rounded,
            color: context.palette.textSecondary,
          ),
        ],
      ),
    );
  }
}
