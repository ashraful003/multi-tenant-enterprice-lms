import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/routes/app_routes.dart';
import '../../../core/theme/app_palette.dart';
import '../../../core/utils/formatters.dart';
import '../../../core/utils/snackbar_utils.dart';
import '../../../core/widgets/state_views.dart';
import '../../../domain/entities/course.dart';
import '../../providers/course_providers.dart';
import '../../providers/learning_providers.dart';
import '../../widgets/course_visuals.dart';
import '../../widgets/app_header.dart';
import 'widgets/completion_view.dart';

class CourseCompletedScreen extends ConsumerWidget {
  const CourseCompletedScreen({super.key, required this.courseId});

  final String courseId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final course = ref.watch(courseByIdProvider(courseId));
    if (course.hasValue) {
      return _CourseCompletedView(course: course.requireValue);
    }
    return Scaffold(
      appBar: const SimpleAppBar(),
      body: AsyncValueView(
        value: course,
        onRetry: () => ref.invalidate(courseByIdProvider(courseId)),
        data: (_) => const LoadingView(),
      ),
    );
  }
}

class _CourseCompletedView extends ConsumerWidget {
  const _CourseCompletedView({required this.course});

  final Course course;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final palette = context.palette;
    final progress = ref.watch(courseProgressProvider(course.id)).value;
    final certificate = ref.watch(certificateForCourseProvider(course.id));
    final seconds = progress?.learningSeconds ?? 0;
    final time = seconds < 3600
        ? Formatters.clock(seconds)
        : '${seconds ~/ 3600}h ${(seconds % 3600) ~/ 60}m';

    final started = ref.watch(progressMapProvider).keys.toSet();
    final nextCourse = (ref.watch(coursesProvider).value ?? const <Course>[])
        .where((c) => c.id != course.id && !started.contains(c.id))
        .firstOrNull;
    final nextArt = nextCourse == null
        ? null
        : CourseVisuals.artFor(nextCourse.image);

    return CompletionView(
      eyebrow: 'Course Completed!',
      message: 'You have successfully completed\n${course.title}.',
      stats: [
        (
          icon: Icons.menu_book_rounded,
          color: context.colors.primary,
          value: '${progress?.completedCount ?? course.lessonCount}',
          label: 'Lessons\nCompleted',
        ),
        (
          icon: Icons.schedule_rounded,
          color: palette.purple,
          value: time,
          label: 'Time Spent',
        ),
        (
          icon: Icons.check_rounded,
          color: palette.success,
          value: '100%',
          label: 'Course Progress',
        ),
      ],
      primaryLabel: 'View Certificate',
      primaryIcon: Icons.workspace_premium_outlined,
      onPrimary: () {
        final cert = certificate.value;
        if (cert != null) {
          context.pushReplacement(AppRoutes.certificate(cert.id));
        } else {
          context.showSnack('Your certificate is being prepared…');
        }
      },
      secondaryLabel: 'Explore More Courses',
      onSecondary: () => context.push(AppRoutes.courses),
      next: nextCourse == null || nextArt == null
          ? null
          : (
              title: nextCourse.title,
              description: nextCourse.subtitle,
              icon: nextArt.icon,
              color: nextArt.colors.first,
              onTap: () => context.push(AppRoutes.course(nextCourse.id)),
            ),
      keepGoingMessage:
          'Small steps lead to big change. Pick your next course and keep '
          'growing!',
      onShare: () {
        Clipboard.setData(
          ClipboardData(
            text: 'I just completed ${course.title} on Proshikhon!',
          ),
        );
        context.showSnack(
          'Achievement copied to share',
          type: SnackType.success,
        );
      },
    );
  }
}
