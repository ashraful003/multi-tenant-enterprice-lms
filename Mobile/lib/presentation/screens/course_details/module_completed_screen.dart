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
import '../../../domain/entities/lesson.dart';
import '../../providers/course_providers.dart';
import '../../providers/learning_providers.dart';
import '../../widgets/course_visuals.dart';
import '../../widgets/app_header.dart';
import 'widgets/completion_view.dart';

class ModuleCompletedScreen extends ConsumerWidget {
  const ModuleCompletedScreen({
    super.key,
    required this.courseId,
    required this.module,
  });

  final String courseId;
  final int module;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final course = ref.watch(courseByIdProvider(courseId));
    final lessons = ref.watch(courseLessonsProvider(courseId));
    if (course.hasValue && lessons.hasValue) {
      return _ModuleCompletedView(
        course: course.requireValue,
        lessons: lessons.requireValue,
        module: module,
      );
    }
    return Scaffold(
      appBar: const SimpleAppBar(),
      body: AsyncValueView(
        value: course.hasError ? course : lessons,
        onRetry: () => ref
          ..invalidate(courseByIdProvider(courseId))
          ..invalidate(courseLessonsProvider(courseId)),
        data: (_) => const LoadingView(),
      ),
    );
  }
}

class _ModuleCompletedView extends ConsumerWidget {
  const _ModuleCompletedView({
    required this.course,
    required this.lessons,
    required this.module,
  });

  final Course course;
  final List<Lesson> lessons;
  final int module;

  String get _champion {
    final topic = course.title
        .replaceAll(RegExp(r'\s+(Training|Course|Masterclass)$'), '')
        .trim();
    return '$topic Champion';
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final palette = context.palette;
    final certificate = ref.watch(certificateForCourseProvider(course.id));
    final art = CourseVisuals.artFor(course.image);

    final sections = <String>[];
    for (final l in lessons) {
      if (!sections.contains(l.section)) sections.add(l.section);
    }
    final index = (module - 1).clamp(
      0,
      sections.isEmpty ? 0 : sections.length - 1,
    );
    final section = sections.isEmpty ? course.title : sections[index];
    final moduleLessons = lessons.where((l) => l.section == section).toList();
    final seconds = moduleLessons.fold<int>(
      0,
      (sum, l) => sum + l.durationSeconds,
    );
    final nextSection = index + 1 < sections.length
        ? sections[index + 1]
        : null;
    final nextFirst = nextSection == null
        ? null
        : lessons.firstWhere((l) => l.section == nextSection);

    void continueLearning() => context.pushReplacement(
      nextFirst == null
          ? AppRoutes.course(course.id)
          : AppRoutes.lesson(course.id, nextFirst.id),
    );

    return CompletionView(
      eyebrow: 'Module Completed!',
      message:
          'You have successfully completed\n'
          'Module ${index + 1}: $section.',
      stats: [
        (
          icon: Icons.menu_book_rounded,
          color: context.colors.primary,
          value: '${moduleLessons.length}',
          label: 'Lessons\nCompleted',
        ),
        (
          icon: Icons.schedule_rounded,
          color: palette.purple,
          value: Formatters.clock(seconds),
          label: 'Time Spent',
        ),
        (
          icon: Icons.check_rounded,
          color: palette.success,
          value: '100%',
          label: 'Module Progress',
        ),
      ],
      primaryLabel: 'View Certificate',
      primaryIcon: Icons.workspace_premium_outlined,
      onPrimary: () {
        final cert = certificate.value;
        if (cert != null) {
          context.push(AppRoutes.certificate(cert.id));
        } else {
          context.showSnack(
            'Your certificate unlocks when you complete all modules.',
          );
        }
      },
      secondaryLabel: nextSection == null
          ? 'Back to Course'
          : 'Continue to Module ${index + 2}',
      onSecondary: continueLearning,
      next: nextSection == null || nextFirst == null
          ? null
          : (
              title: 'Module ${index + 2}: $nextSection',
              description: nextFirst.description,
              icon: art.icon,
              color: art.colors.first,
              onTap: continueLearning,
            ),
      keepGoingMessage:
          'You’re on the right track. Complete all modules to become a '
          '$_champion!',
      onShare: () {
        Clipboard.setData(
          ClipboardData(
            text:
                'I just completed Module ${index + 1}: $section of '
                '${course.title} on Proshikhon!',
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
