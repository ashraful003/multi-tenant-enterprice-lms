import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/routes/app_routes.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_dimensions.dart';
import '../../core/theme/app_palette.dart';
import '../../core/utils/formatters.dart';
import '../../core/widgets/app_card.dart';
import '../../core/widgets/progress_widgets.dart';
import '../../domain/entities/course.dart';
import '../providers/learning_providers.dart';
import 'bookmark_button.dart';
import 'course_visuals.dart';

class CourseCard extends ConsumerWidget {
  const CourseCard({super.key, required this.course, this.width});

  final Course course;

  final double? width;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final progress = ref.watch(progressMapProvider.select((m) => m[course.id]));
    final card = AppCard(
      padding: EdgeInsets.zero,
      onTap: () => context.push(AppRoutes.course(course.id)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          AspectRatio(
            aspectRatio: 16 / 9,
            child: CourseThumbnail(
              image: course.image,
              radius: AppRadius.lg,
              overlay: Stack(
                children: [
                  Positioned(
                    top: 6,
                    right: 6,
                    child: BookmarkButton(courseId: course.id, filled: true),
                  ),
                  Positioned(
                    left: 10,
                    bottom: 10,
                    child: _DifficultyChip(course.difficulty),
                  ),
                ],
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(
              AppSpacing.sm,
              AppSpacing.sm,
              AppSpacing.sm,
              AppSpacing.sm,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  course.title,
                  style: context.text.titleSmall?.copyWith(fontSize: 15),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 4),
                Text(
                  course.instructor,
                  style: context.text.bodySmall,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: AppSpacing.xs),
                CourseMetaRow(course: course),
                if (progress != null) ...[
                  const SizedBox(height: AppSpacing.sm),
                  Row(
                    children: [
                      Expanded(child: AppProgressBar(value: progress.fraction)),
                      const SizedBox(width: AppSpacing.xs),
                      Text(
                        '${progress.percent}%',
                        style: context.text.labelMedium,
                      ),
                    ],
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
    return width == null ? card : SizedBox(width: width, child: card);
  }
}

class CourseListCard extends ConsumerWidget {
  const CourseListCard({super.key, required this.course, this.trailing});

  final Course course;
  final Widget? trailing;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final progress = ref.watch(progressMapProvider.select((m) => m[course.id]));
    return AppCard(
      padding: const EdgeInsets.all(AppSpacing.sm),
      onTap: () => context.push(AppRoutes.course(course.id)),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          SizedBox(
            width: 108,
            height: 100,
            child: CourseThumbnail(
              image: course.image,
              showLabel: false,
              iconScale: 0.3,
            ),
          ),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: Text(
                        course.title,
                        style: context.text.titleSmall,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                    trailing ?? BookmarkButton(courseId: course.id),
                  ],
                ),
                Text(
                  course.instructor,
                  style: context.text.bodySmall,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 6),
                CourseMetaRow(course: course, showDifficulty: true),
                if (progress != null) ...[
                  const SizedBox(height: AppSpacing.xs),
                  Row(
                    children: [
                      Expanded(
                        child: AppProgressBar(
                          value: progress.fraction,
                          height: 6,
                        ),
                      ),
                      const SizedBox(width: AppSpacing.xs),
                      Text(
                        '${progress.percent}%',
                        style: context.text.labelSmall,
                      ),
                    ],
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class CourseMetaRow extends StatelessWidget {
  const CourseMetaRow({
    super.key,
    required this.course,
    this.showDifficulty = false,
  });

  final Course course;
  final bool showDifficulty;

  @override
  Widget build(BuildContext context) {
    final style = context.text.labelSmall?.copyWith(
      color: context.palette.textSecondary,
    );
    Widget item(IconData icon, String text, [Color? color]) => Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 14, color: color ?? context.palette.textMuted),
        const SizedBox(width: 3),
        Text(text, style: style),
      ],
    );
    return Wrap(
      spacing: AppSpacing.sm,
      runSpacing: 4,
      children: [
        item(
          Icons.star_rounded,
          course.rating.toStringAsFixed(1),
          AppColors.gold,
        ),
        item(
          Icons.schedule_rounded,
          Formatters.durationMinutes(course.durationMinutes),
        ),
        item(
          Icons.play_lesson_outlined,
          Formatters.plural(course.lessonCount, 'lesson'),
        ),
        if (showDifficulty)
          item(Icons.signal_cellular_alt_rounded, course.difficulty.label),
      ],
    );
  }
}

class _DifficultyChip extends StatelessWidget {
  const _DifficultyChip(this.difficulty);
  final Difficulty difficulty;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: Colors.black.withValues(alpha: 0.45),
        borderRadius: BorderRadius.circular(AppRadius.xs),
      ),
      child: Text(
        difficulty.label,
        style: const TextStyle(
          color: Colors.white,
          fontSize: 11,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }
}

extension DifficultyColors on Difficulty {
  Color color(BuildContext context) => switch (this) {
    Difficulty.beginner => context.palette.success,
    Difficulty.intermediate => context.colors.primary,
    Difficulty.advanced => context.palette.purple,
  };
}
