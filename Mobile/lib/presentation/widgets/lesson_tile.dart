import 'package:flutter/material.dart';

import '../../core/theme/app_dimensions.dart';
import '../../core/theme/app_palette.dart';
import '../../core/utils/formatters.dart';
import '../../domain/entities/lesson.dart';

enum LessonTileState { completed, current, available }

class LessonTile extends StatelessWidget {
  const LessonTile({
    super.key,
    required this.lesson,
    required this.number,
    required this.state,
    this.onTap,
    this.isPlaying = false,
  });

  final Lesson lesson;
  final int number;
  final LessonTileState state;
  final VoidCallback? onTap;

  final bool isPlaying;

  IconData get _typeIcon => switch (lesson.type) {
    LessonType.video => Icons.ondemand_video_rounded,
    LessonType.reading => Icons.article_outlined,
    LessonType.quiz => Icons.quiz_outlined,
  };

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final primary = context.colors.primary;
    final highlighted = isPlaying || state == LessonTileState.current;

    final numberBg = switch (state) {
      LessonTileState.completed => palette.successSoft,
      LessonTileState.current => primary,
      LessonTileState.available => palette.surfaceAlt,
    };
    final numberFg = switch (state) {
      LessonTileState.completed => palette.success,
      LessonTileState.current => Colors.white,
      LessonTileState.available => palette.textSecondary,
    };

    final Widget trailing = switch (state) {
      LessonTileState.completed => Icon(
        Icons.check_circle_rounded,
        color: palette.success,
      ),
      LessonTileState.current when isPlaying => Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
        decoration: BoxDecoration(
          color: palette.primarySoft,
          borderRadius: BorderRadius.circular(AppRadius.pill),
        ),
        child: Text(
          'Now Playing',
          style: context.text.labelMedium?.copyWith(color: primary),
        ),
      ),
      LessonTileState.current => Icon(
        Icons.play_circle_fill_rounded,
        color: primary,
        size: 30,
      ),
      LessonTileState.available => Icon(
        lesson.isQuiz ? Icons.chevron_right_rounded : Icons.play_circle_outline,
        color: palette.textMuted,
      ),
    };

    return Material(
      color: highlighted ? palette.primarySoft.withValues(alpha: 0.6) : null,
      borderRadius: BorderRadius.circular(AppRadius.md),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(AppRadius.md),
        child: Padding(
          padding: const EdgeInsets.symmetric(
            horizontal: AppSpacing.sm,
            vertical: AppSpacing.sm,
          ),
          child: Row(
            children: [
              CircleAvatar(
                radius: 17,
                backgroundColor: numberBg,
                child: state == LessonTileState.completed
                    ? Icon(Icons.check_rounded, size: 18, color: numberFg)
                    : Text(
                        '$number',
                        style: context.text.titleSmall?.copyWith(
                          color: numberFg,
                        ),
                      ),
              ),
              const SizedBox(width: AppSpacing.sm),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      lesson.title,
                      style: context.text.titleSmall,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 2),
                    Row(
                      children: [
                        Icon(_typeIcon, size: 14, color: palette.textMuted),
                        const SizedBox(width: 4),
                        Flexible(
                          child: Text(
                            '${lesson.type.label} · '
                            '${Formatters.clock(lesson.durationSeconds)}',
                            style: context.text.labelSmall,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(width: AppSpacing.xs),
              trailing,
            ],
          ),
        ),
      ),
    );
  }
}
