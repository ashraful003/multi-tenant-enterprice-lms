import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/routes/app_routes.dart';
import '../../../core/theme/app_dimensions.dart';
import '../../../core/widgets/state_views.dart';
import '../../../data/datasources/remote/training_models.dart';
import '../../providers/training_providers.dart';

/// Modules and their segments; each one opens when the one before it has been completed.
class TrainingCourseScreen extends ConsumerWidget {
  const TrainingCourseScreen({super.key, required this.courseId});

  final String courseId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final outline = ref.watch(courseOutlineProvider(courseId));
    return Scaffold(
      appBar: AppBar(title: Text(outline.value?.title ?? 'Course')),
      body: AsyncValueView<CourseOutline>(
        value: outline,
        onRetry: () => ref.invalidate(courseOutlineProvider(courseId)),
        data: (course) => ListView(
          padding: const EdgeInsets.all(AppSpacing.md),
          children: [
            LinearProgressIndicator(value: course.progressPct / 100),
            const SizedBox(height: AppSpacing.xs),
            Text('${course.progressPct.round()}% complete'),
            for (final (index, module) in course.modules.indexed) ...[
              Padding(
                padding: const EdgeInsets.only(
                  top: AppSpacing.lg,
                  bottom: AppSpacing.xs,
                ),
                child: Text(
                  'Module ${index + 1}: ${module.title}',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
              ),
              for (final segment in module.segments)
                ListTile(
                  enabled: !segment.locked,
                  contentPadding: EdgeInsets.zero,
                  leading: Icon(
                    segment.locked
                        ? Icons.lock_rounded
                        : doneStatuses.contains(segment.status)
                        ? Icons.check_circle_rounded
                        : segment.isVideo
                        ? Icons.play_circle_outline_rounded
                        : Icons.article_outlined,
                    semanticLabel: segment.locked ? 'Locked' : segment.status,
                  ),
                  title: Text(segment.title),
                  subtitle: Text(
                    [
                      '${(segment.durationSec / 60).ceil()} min',
                      if (segment.hasQuiz) 'quiz',
                      if (segment.rewatchRequired) 'watch again to retry',
                      if (!segment.locked &&
                          segment.coveragePct > 0 &&
                          !doneStatuses.contains(segment.status))
                        '${segment.coveragePct.round()}%',
                    ].join(' · '),
                  ),
                  onTap: () async {
                    await context.push(
                      AppRoutes.trainingSegment(courseId, segment.id),
                    );
                    ref.invalidate(courseOutlineProvider(courseId));
                  },
                ),
              if (module.finalQuiz case final exam?)
                ListTile(
                  enabled: exam.unlocked,
                  contentPadding: EdgeInsets.zero,
                  leading: Icon(
                    exam.unlocked ? Icons.quiz_outlined : Icons.lock_rounded,
                    semanticLabel: exam.unlocked ? 'Final exam' : 'Locked',
                  ),
                  title: Text('Final exam: ${exam.title}'),
                  onTap: () async {
                    await context.push(
                      AppRoutes.trainingQuiz(courseId, exam.id),
                    );
                    ref.invalidate(courseOutlineProvider(courseId));
                  },
                ),
            ],
          ],
        ),
      ),
    );
  }
}
