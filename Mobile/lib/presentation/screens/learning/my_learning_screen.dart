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
import '../../providers/learning_providers.dart';
import '../../widgets/app_header.dart';
import '../home/widgets/home_header.dart';
import 'widgets/keep_going_banner.dart';
import 'widgets/learning_course_card.dart';

class MyLearningScreen extends ConsumerWidget {
  const MyLearningScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final summary = ref.watch(learningSummaryProvider);

    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: AsyncValueView(
          value: summary,
          onRetry: () => ref.invalidate(learningSummaryProvider),
          data: (s) => DefaultTabController(
            length: 4,
            child: NestedScrollView(
              headerSliverBuilder: (context, _) => [
                const SliverResponsivePadding(
                  top: AppSpacing.xs,
                  sliver: SliverToBoxAdapter(
                    child: HomeHeader(showSearch: true),
                  ),
                ),
                const SliverResponsivePadding(
                  top: AppSpacing.md,
                  sliver: SliverToBoxAdapter(
                    child: PageTitle(
                      title: 'My Learning',
                      subtitle:
                          'Track your courses, continue where you left off, '
                          'and achieve your goals.',
                    ),
                  ),
                ),
                SliverResponsivePadding(
                  top: AppSpacing.sm,
                  sliver: SliverToBoxAdapter(
                    child: AppCard(
                      onTap: () => context.push(AppRoutes.training),
                      child: const Row(
                        children: [
                          Icon(Icons.workspace_premium_outlined),
                          SizedBox(width: AppSpacing.sm),
                          Expanded(
                            child: Text(
                              'Company training\nCourses your organisation assigns to you',
                            ),
                          ),
                          Icon(Icons.chevron_right_rounded),
                        ],
                      ),
                    ),
                  ),
                ),
                SliverOverlapAbsorber(
                  handle: NestedScrollView.sliverOverlapAbsorberHandleFor(
                    context,
                  ),
                  sliver: SliverPersistentHeader(
                    pinned: true,
                    delegate: _TabBarDelegate(
                      padding: context.responsive.pagePadding,
                    ),
                  ),
                ),
              ],
              body: TabBarView(
                children: [
                  _CourseList(items: s.enrolled, emptyAll: true),
                  _CourseList(items: s.inProgress),
                  _CourseList(items: s.completed),
                  _CourseList(items: s.notStarted),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _CourseList extends StatelessWidget {
  const _CourseList({required this.items, this.emptyAll = false});

  final List<EnrolledCourse> items;
  final bool emptyAll;

  @override
  Widget build(BuildContext context) {
    return Builder(
      builder: (context) => CustomScrollView(
        slivers: [
          SliverOverlapInjector(
            handle: NestedScrollView.sliverOverlapAbsorberHandleFor(context),
          ),
          if (items.isEmpty)
            SliverFillRemaining(
              hasScrollBody: false,
              child: EmptyView(
                icon: Icons.menu_book_outlined,
                title: emptyAll ? 'No courses yet' : 'Nothing here yet',
                message: emptyAll
                    ? 'Enroll in a course to start tracking your progress.'
                    : 'Courses will appear here as you learn.',
                actionLabel: emptyAll ? 'Browse Courses' : null,
                onAction: emptyAll
                    ? () => context.push(AppRoutes.courses)
                    : null,
              ),
            )
          else
            SliverResponsivePadding(
              top: AppSpacing.md,
              bottom: AppSpacing.xxl,
              sliver: SliverList.list(
                children: [
                  for (final item in items) ...[
                    LearningCourseCard(item: item),
                    const SizedBox(height: AppSpacing.sm),
                  ],
                  const SizedBox(height: AppSpacing.sm),
                  const KeepGoingBanner(),
                ],
              ),
            ),
        ],
      ),
    );
  }
}

class _TabBarDelegate extends SliverPersistentHeaderDelegate {
  _TabBarDelegate({required this.padding});

  final double padding;

  static const _height = 44.0;

  @override
  double get minExtent => _height;
  @override
  double get maxExtent => _height;

  @override
  Widget build(BuildContext context, double shrinkOffset, bool overlaps) {
    final palette = context.palette;
    return ColoredBox(
      color: Theme.of(context).scaffoldBackgroundColor,
      child: Padding(
        padding: EdgeInsets.symmetric(horizontal: padding),
        child: TabBar(
          labelPadding: EdgeInsets.zero,
          indicatorSize: TabBarIndicatorSize.label,
          indicatorWeight: 2.5,
          indicatorColor: context.colors.primary,
          dividerColor: palette.border,
          dividerHeight: 1,
          labelColor: context.colors.primary,
          unselectedLabelColor: palette.textSecondary,
          labelStyle: context.text.labelLarge?.copyWith(
            fontSize: 13.5,
            fontWeight: FontWeight.w600,
          ),
          unselectedLabelStyle: context.text.labelLarge?.copyWith(
            fontSize: 13.5,
            fontWeight: FontWeight.w500,
          ),
          tabs: const [
            _TabLabel('All Courses'),
            _TabLabel('In Progress'),
            _TabLabel('Completed'),
            _TabLabel('Not Started'),
          ],
        ),
      ),
    );
  }

  @override
  bool shouldRebuild(_TabBarDelegate old) => old.padding != padding;
}

class _TabLabel extends StatelessWidget {
  const _TabLabel(this.text);
  final String text;

  @override
  Widget build(BuildContext context) {
    return Tab(
      height: _TabBarDelegate._height - 1,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 6),
        child: FittedBox(fit: BoxFit.scaleDown, child: Text(text)),
      ),
    );
  }
}
