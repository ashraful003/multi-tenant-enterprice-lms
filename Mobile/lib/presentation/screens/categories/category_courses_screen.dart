import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/theme/app_dimensions.dart';
import '../../../core/theme/app_palette.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/state_views.dart';
import '../../../domain/entities/category.dart';
import '../../providers/course_providers.dart';
import '../../widgets/app_header.dart';
import '../../widgets/course_visuals.dart';
import '../courses/widgets/course_results.dart';

class CategoryCoursesScreen extends ConsumerWidget {
  const CategoryCoursesScreen({super.key, required this.categoryId});

  final String categoryId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final category = ref.watch(categoryByIdProvider(categoryId));
    final courses = ref.watch(coursesByCategoryProvider(categoryId));

    return Scaffold(
      appBar: SimpleAppBar(title: category.value?.name ?? 'Category'),
      body: AsyncValueView(
        value: category,
        onRetry: () => ref.invalidate(categoryByIdProvider(categoryId)),
        data: (c) => CustomScrollView(
          slivers: [
            SliverResponsivePadding(
              sliver: SliverToBoxAdapter(child: _CategoryBanner(category: c)),
            ),
            const SliverToBoxAdapter(child: SizedBox(height: AppSpacing.lg)),
            ...courses.when(
              data: (list) => list.isEmpty
                  ? [
                      const SliverFillRemaining(
                        hasScrollBody: false,
                        child: EmptyView(
                          title: 'No courses yet',
                          message:
                              'New training in this category is coming soon.',
                          icon: Icons.hourglass_empty_rounded,
                        ),
                      ),
                    ]
                  : [CourseResultsSliver(courses: list)],
              loading: () => [const SliverFillRemaining(child: LoadingView())],
              error: (e, _) => [
                SliverFillRemaining(child: ErrorView(error: e)),
              ],
            ),
            const SliverToBoxAdapter(child: SizedBox(height: AppSpacing.xxl)),
          ],
        ),
      ),
    );
  }
}

class _CategoryBanner extends StatelessWidget {
  const _CategoryBanner({required this.category});

  final Category category;

  @override
  Widget build(BuildContext context) {
    final color = Color(category.colorValue);
    return Container(
      padding: const EdgeInsets.all(AppSpacing.lg),
      decoration: BoxDecoration(
        color: color.withValues(alpha: context.isDark ? 0.18 : 0.1),
        borderRadius: BorderRadius.circular(AppRadius.xl),
      ),
      child: Row(
        children: [
          IconBadge(
            icon: CourseVisuals.categoryIcon(category.iconKey),
            color: color,
            size: 60,
            background: color.withValues(alpha: 0.18),
          ),
          const SizedBox(width: AppSpacing.md),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(category.name, style: context.text.titleLarge),
                const SizedBox(height: 4),
                Text(category.description, style: context.text.bodyMedium),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
