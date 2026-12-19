import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/routes/app_routes.dart';
import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/theme/app_palette.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/widgets/app_card.dart';
import '../../../../core/widgets/progress_widgets.dart';
import '../../../../domain/entities/course.dart';
import '../../../../domain/entities/course_progress.dart';
import '../../../../domain/entities/lesson.dart';
import '../../../widgets/course_visuals.dart';

class CourseHeader extends StatelessWidget {
  const CourseHeader({
    super.key,
    required this.course,
    this.lessons,
    this.progress,
  });

  final Course course;

  final List<Lesson>? lessons;
  final CourseProgress? progress;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _PreviewBanner(course: course, lessons: lessons),
        const SizedBox(height: AppSpacing.md),
        Text(
          course.title,
          style: context.text.headlineSmall?.copyWith(
            fontSize: 25,
            fontWeight: FontWeight.w800,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          course.subtitle,
          style: context.text.bodyLarge?.copyWith(
            color: palette.textSecondary,
            fontWeight: FontWeight.w500,
          ),
        ),
        const SizedBox(height: AppSpacing.xs),
        Text(
          course.description,
          style: context.text.bodyMedium?.copyWith(
            color: palette.textSecondary,
            height: 1.45,
          ),
        ),
        const SizedBox(height: AppSpacing.md),
        _StatsRow(course: course, lessons: lessons),
        if (progress != null) ...[
          const SizedBox(height: AppSpacing.md),
          _ProgressCard(progress: progress!),
        ],
      ],
    );
  }
}

class _PreviewBanner extends StatelessWidget {
  const _PreviewBanner({required this.course, this.lessons});

  final Course course;
  final List<Lesson>? lessons;

  @override
  Widget build(BuildContext context) {
    final first = lessons?.firstOrNull;
    return AspectRatio(
      aspectRatio: 16 / 7.8,
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(AppRadius.md),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: course.lessonIds.isEmpty
              ? null
              : () => context.push(
                  AppRoutes.lesson(course.id, course.lessonIds.first),
                ),
          child: Stack(
            fit: StackFit.expand,
            children: [
              CourseThumbnail(
                image: course.image,
                radius: AppRadius.md,
                showLabel: false,
                iconScale: 0.22,
              ),
              const DecoratedBox(
                decoration: BoxDecoration(color: Color(0x1F000000)),
              ),
              Center(
                child: Container(
                  width: 58,
                  height: 58,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: Colors.black.withValues(alpha: 0.3),
                    border: Border.all(color: Colors.white, width: 2.5),
                  ),
                  child: const Icon(
                    Icons.play_arrow_rounded,
                    color: Colors.white,
                    size: 36,
                  ),
                ),
              ),
              if (first != null)
                Positioned(
                  right: 10,
                  bottom: 10,
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 7,
                      vertical: 3,
                    ),
                    decoration: BoxDecoration(
                      color: Colors.black.withValues(alpha: 0.72),
                      borderRadius: BorderRadius.circular(AppRadius.xs),
                    ),
                    child: Text(
                      Formatters.clock(first.durationSeconds),
                      style: const TextStyle(
                        color: Colors.white,
                        fontWeight: FontWeight.w600,
                        fontSize: 12,
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _StatsRow extends StatelessWidget {
  const _StatsRow({required this.course, this.lessons});

  final Course course;
  final List<Lesson>? lessons;

  static String _duration(int minutes) {
    if (minutes < 60) return '$minutes min';
    final hours = (minutes / 60).round();
    return '~ $hours ${hours == 1 ? 'Hour' : 'Hours'}';
  }

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final quizzes = lessons?.where((l) => l.isQuiz).length ?? 0;
    final items = [
      (
        Icons.school_rounded,
        context.colors.primary,
        '${course.lessonCount}',
        'Modules',
      ),
      (Icons.description_rounded, palette.purple, '$quizzes', 'Assessments'),
      (
        Icons.bar_chart_rounded,
        palette.orange,
        course.difficulty.label,
        'Level',
      ),
      (
        Icons.schedule_rounded,
        palette.success,
        _duration(course.durationMinutes),
        'Duration',
      ),
    ];
    return Container(
      padding: const EdgeInsets.symmetric(vertical: AppSpacing.sm),
      decoration: BoxDecoration(
        color: context.colors.surface,
        borderRadius: BorderRadius.circular(AppRadius.md),
        border: Border.all(color: palette.border),
      ),
      child: IntrinsicHeight(
        child: Row(
          children: [
            for (var i = 0; i < items.length; i++) ...[
              if (i > 0) VerticalDivider(width: 1, color: palette.border),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 2),
                  child: Column(
                    children: [
                      Container(
                        width: 34,
                        height: 34,
                        decoration: BoxDecoration(
                          color: items[i].$2.withValues(alpha: 0.12),
                          shape: BoxShape.circle,
                        ),
                        child: Icon(items[i].$1, size: 18, color: items[i].$2),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        items[i].$3,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: context.text.titleSmall?.copyWith(
                          fontSize: 13.5,
                          fontWeight: FontWeight.w700,
                          color: palette.textPrimary,
                        ),
                      ),
                      Text(
                        items[i].$4,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: context.text.labelSmall?.copyWith(
                          fontSize: 11,
                          color: palette.textSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _ProgressCard extends StatelessWidget {
  const _ProgressCard({required this.progress});
  final CourseProgress progress;

  @override
  Widget build(BuildContext context) {
    final done = progress.isCompleted;
    return AppCard(
      elevated: false,
      color: context.palette.primarySoft.withValues(alpha: 0.5),
      borderColor: Colors.transparent,
      child: Row(
        children: [
          ProgressRing(
            value: progress.fraction,
            size: 56,
            strokeWidth: 6,
            color: done ? context.palette.success : null,
            child: Text('${progress.percent}%', style: context.text.labelLarge),
          ),
          const SizedBox(width: AppSpacing.md),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  done ? 'Course completed' : 'Your progress',
                  style: context.text.titleSmall,
                ),
                const SizedBox(height: 2),
                Text(
                  '${progress.completedCount} of ${progress.totalLessons} '
                  'modules completed',
                  style: context.text.bodySmall,
                ),
                const SizedBox(height: AppSpacing.xs),
                AppProgressBar(
                  value: progress.fraction,
                  color: done ? context.palette.success : null,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
