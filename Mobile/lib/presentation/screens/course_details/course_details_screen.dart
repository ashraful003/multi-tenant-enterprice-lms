import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/routes/app_routes.dart';
import '../../../core/theme/app_dimensions.dart';
import '../../../core/utils/snackbar_utils.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/state_views.dart';
import '../../../domain/entities/course.dart';
import '../../providers/course_providers.dart';
import '../../providers/learning_providers.dart';
import '../../widgets/app_header.dart';
import '../../widgets/bookmark_button.dart';
import '../../widgets/offline_download_button.dart';
import 'widgets/course_cta_bar.dart';
import 'widgets/course_header.dart';
import 'widgets/course_tabs.dart';

class CourseDetailsScreen extends ConsumerWidget {
  const CourseDetailsScreen({super.key, required this.courseId});

  final String courseId;

  Future<void> _share(BuildContext context, Course? course) async {
    if (course == null) return;
    await Clipboard.setData(
      ClipboardData(
        text:
            '${course.title} on Proshikhon\n'
            'proshikhon://app${AppRoutes.course(course.id)}',
      ),
    );
    if (context.mounted) {
      context.showSnack('Course link copied', type: SnackType.success);
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final course = ref.watch(courseByIdProvider(courseId));
    return Scaffold(
      appBar: SimpleAppBar(
        actions: [
          if (course.value case final c?) OfflineDownloadButton(course: c),
          BookmarkButton(courseId: courseId),
          IconButton(
            tooltip: 'Share',
            onPressed: () => _share(context, course.value),
            icon: const Icon(Icons.share_outlined, size: 22),
          ),
          const SizedBox(width: AppSpacing.xs),
        ],
      ),
      body: AsyncValueView(
        value: course,
        onRetry: () => ref.invalidate(courseByIdProvider(courseId)),
        data: (c) => _Body(course: c),
      ),
      bottomNavigationBar: course.hasValue
          ? CourseCtaBar(course: course.requireValue)
          : null,
    );
  }
}

class _Body extends ConsumerWidget {
  const _Body({required this.course});

  final Course course;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final lessons = ref.watch(courseLessonsProvider(course.id));
    final progress = ref.watch(courseProgressProvider(course.id)).value;

    return CustomScrollView(
      slivers: [
        SliverResponsivePadding(
          top: AppSpacing.xxs,
          sliver: SliverToBoxAdapter(
            child: CourseHeader(
              course: course,
              lessons: lessons.value,
              progress: progress,
            ),
          ),
        ),
        const SliverToBoxAdapter(child: SizedBox(height: AppSpacing.sm)),
        SliverResponsivePadding(
          bottom: AppSpacing.xl,
          sliver: SliverToBoxAdapter(
            child: CourseTabs(
              course: course,
              lessons: lessons,
              progress: progress,
            ),
          ),
        ),
      ],
    );
  }
}
