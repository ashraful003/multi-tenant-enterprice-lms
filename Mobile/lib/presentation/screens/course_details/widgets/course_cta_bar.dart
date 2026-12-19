import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/errors/error_handler.dart';
import '../../../../core/routes/app_routes.dart';
import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/utils/snackbar_utils.dart';
import '../../../../core/widgets/app_button.dart';
import '../../../../domain/entities/course.dart';
import '../../../../domain/entities/learning_summary.dart';
import '../../../controllers/learning_controller.dart';
import '../../../providers/learning_providers.dart';

class CourseCtaBar extends ConsumerStatefulWidget {
  const CourseCtaBar({super.key, required this.course});

  final Course course;

  @override
  ConsumerState<CourseCtaBar> createState() => _CourseCtaBarState();
}

class _CourseCtaBarState extends ConsumerState<CourseCtaBar> {
  bool _busy = false;

  Future<void> _onPressed() async {
    final course = widget.course;
    final progress = ref.read(courseProgressProvider(course.id)).value;
    setState(() => _busy = true);
    try {
      if (progress != null && progress.isCompleted) {
        final cert = await ref.read(
          certificateForCourseProvider(course.id).future,
        );
        if (!mounted) return;
        if (cert != null) {
          context.push(AppRoutes.certificate(cert.id));
        } else {
          context.push(AppRoutes.lesson(course.id, course.lessonIds.first));
        }
        return;
      }

      final enrolled =
          progress ??
          await ref.read(learningControllerProvider.notifier).enroll(course.id);
      if (!mounted) return;
      if (progress == null) {
        context.showSnack(
          'You’re enrolled in ${course.title}!',
          type: SnackType.success,
        );
      }
      final next = EnrolledCourse.nextLessonIdFor(course, enrolled);
      if (next != null) context.push(AppRoutes.lesson(course.id, next));
    } catch (e) {
      if (mounted) {
        context.showSnack(messageFromError(e), type: SnackType.error);
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final progress = ref.watch(courseProgressProvider(widget.course.id)).value;
    final label = switch (progress) {
      null => 'Start Learning',
      final p when p.isCompleted => 'View Certificate',
      final p when p.completedCount == 0 => 'Start Learning',
      _ => 'Continue Learning',
    };

    return ColoredBox(
      color: Theme.of(context).scaffoldBackgroundColor,
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(
            AppSpacing.page,
            AppSpacing.sm,
            AppSpacing.page,
            AppSpacing.sm,
          ),
          child: Center(
            heightFactor: 1,
            child: ConstrainedBox(
              constraints: const BoxConstraints(
                maxWidth: AppSizes.maxFormWidth,
              ),
              child: AppButton(
                label: label,
                trailingIcon: Icons.arrow_forward_rounded,
                isLoading: _busy,
                onPressed: _onPressed,
              ),
            ),
          ),
        ),
      ),
    );
  }
}
