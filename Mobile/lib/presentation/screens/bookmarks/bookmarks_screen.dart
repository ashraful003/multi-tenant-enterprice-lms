import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/routes/app_routes.dart';
import '../../../core/theme/app_dimensions.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/state_views.dart';
import '../../controllers/bookmark_controller.dart';
import '../../widgets/app_header.dart';
import '../courses/widgets/course_results.dart';

class BookmarksScreen extends ConsumerWidget {
  const BookmarksScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final courses = ref.watch(bookmarkedCoursesProvider);
    return Scaffold(
      appBar: const SimpleAppBar(),
      body: SafeArea(
        bottom: false,
        child: CustomScrollView(
          slivers: [
            SliverResponsivePadding(
              sliver: SliverToBoxAdapter(
                child: PageTitle(
                  title: 'Saved Courses',
                  subtitle: courses.value == null
                      ? 'Courses you bookmark appear here.'
                      : '${courses.value!.length} saved for later',
                ),
              ),
            ),
            ...courses.when(
              skipLoadingOnReload: true,
              data: (list) => list.isEmpty
                  ? [
                      SliverFillRemaining(
                        hasScrollBody: false,
                        child: EmptyView(
                          icon: Icons.bookmark_border_rounded,
                          title: 'No saved courses',
                          message:
                              'Tap the bookmark icon on any course to save '
                              'it for later.',
                          actionLabel: 'Explore Courses',
                          onAction: () => context.push(AppRoutes.courses),
                        ),
                      ),
                    ]
                  : [CourseResultsSliver(courses: list)],
              loading: () => [const SliverFillRemaining(child: LoadingView())],
              error: (e, _) => [
                SliverFillRemaining(
                  child: ErrorView(
                    error: e,
                    onRetry: () => ref.invalidate(bookmarkControllerProvider),
                  ),
                ),
              ],
            ),
            const SliverToBoxAdapter(child: SizedBox(height: AppSpacing.xxl)),
          ],
        ),
      ),
    );
  }
}
