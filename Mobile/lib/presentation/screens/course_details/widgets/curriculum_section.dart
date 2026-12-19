import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/routes/app_routes.dart';
import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/theme/app_palette.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/widgets/app_card.dart';
import '../../../../core/widgets/state_views.dart';
import '../../../../domain/entities/course.dart';
import '../../../../domain/entities/course_progress.dart';
import '../../../../domain/entities/learning_summary.dart';
import '../../../../domain/entities/lesson.dart';
import '../../../widgets/lesson_tile.dart';

class CurriculumSection extends StatelessWidget {
  const CurriculumSection({
    super.key,
    required this.course,
    required this.lessons,
    this.progress,
  });

  final Course course;
  final List<Lesson> lessons;
  final CourseProgress? progress;

  @override
  Widget build(BuildContext context) {
    if (lessons.isEmpty) {
      return const EmptyView(
        title: 'Curriculum coming soon',
        message: 'Lessons for this course have not been published yet.',
        icon: Icons.menu_book_outlined,
      );
    }

    final sections = <String, List<Lesson>>{};
    for (final l in lessons) {
      sections.putIfAbsent(l.section, () => []).add(l);
    }
    final nextId = EnrolledCourse.nextLessonIdFor(course, progress);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: Text('Course Curriculum', style: context.text.titleLarge),
            ),
            Text(
              Formatters.plural(lessons.length, 'lesson'),
              style: context.text.bodySmall,
            ),
          ],
        ),
        const SizedBox(height: AppSpacing.sm),
        for (final entry in sections.entries) ...[
          AppCard(
            padding: const EdgeInsets.all(AppSpacing.xs),
            child: Theme(
              data: Theme.of(context)
                  .copyWith(dividerColor: Colors.transparent),
              child: ExpansionTile(
                initiallyExpanded: true,
                tilePadding: const EdgeInsets.symmetric(
                  horizontal: AppSpacing.sm,
                ),
                title: Text(entry.key, style: context.text.titleSmall),
                subtitle: Text(
                  _sectionSubtitle(entry.value),
                  style: context.text.bodySmall,
                ),
                children: [
                  for (final lesson in entry.value)
                    LessonTile(
                      lesson: lesson,
                      number: lesson.order,
                      state: progress?.isLessonCompleted(lesson.id) == true
                          ? LessonTileState.completed
                          : (progress != null && lesson.id == nextId)
                          ? LessonTileState.current
                          : LessonTileState.available,
                      onTap: () =>
                          context.push(AppRoutes.lesson(course.id, lesson.id)),
                    ),
                ],
              ),
            ),
          ),
          const SizedBox(height: AppSpacing.sm),
        ],
        if (progress == null)
          Padding(
            padding: const EdgeInsets.only(top: AppSpacing.xs),
            child: Text(
              'Tip: enroll to track your progress and earn a certificate.',
              style: context.text.bodySmall?.copyWith(
                color: context.palette.textMuted,
              ),
            ),
          ),
      ],
    );
  }

  String _sectionSubtitle(List<Lesson> list) {
    final done = progress == null
        ? 0
        : list.where((l) => progress!.isLessonCompleted(l.id)).length;
    final minutes = list.fold<int>(0, (s, l) => s + l.durationSeconds) ~/ 60;
    return '$done/${list.length} completed · $minutes min';
  }
}
