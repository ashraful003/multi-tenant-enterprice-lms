import 'package:flutter/material.dart';

import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/theme/app_palette.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../domain/entities/lesson.dart';

enum ModuleLessonState { playing, completed, available, locked }

class ModuleLessonsCard extends StatelessWidget {
  const ModuleLessonsCard({
    super.key,
    required this.lessons,
    required this.stateOf,
    required this.onTap,
  });

  final List<Lesson> lessons;
  final ModuleLessonState Function(Lesson) stateOf;
  final void Function(Lesson, ModuleLessonState) onTap;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        for (var i = 0; i < lessons.length; i++) ...[
          if (i > 0) const SizedBox(height: 6),
          _Row(
            lesson: lessons[i],
            number: i + 1,
            state: stateOf(lessons[i]),
            onTap: () => onTap(lessons[i], stateOf(lessons[i])),
          ),
        ],
      ],
    );
  }
}

class _Row extends StatelessWidget {
  const _Row({
    required this.lesson,
    required this.number,
    required this.state,
    required this.onTap,
  });

  final Lesson lesson;
  final int number;
  final ModuleLessonState state;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final primary = context.colors.primary;
    final playing = state == ModuleLessonState.playing;

    final (Color circleBg, Color circleFg) = switch (state) {
      ModuleLessonState.playing => (primary, Colors.white),
      ModuleLessonState.completed => (palette.successSoft, palette.success),
      _ => (palette.border, palette.textPrimary),
    };

    final Widget? trailing = switch (state) {
      ModuleLessonState.playing => Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
        decoration: BoxDecoration(
          color: primary.withValues(alpha: 0.12),
          borderRadius: BorderRadius.circular(AppRadius.pill),
        ),
        child: Text(
          'Now Playing',
          style: context.text.labelSmall?.copyWith(
            color: primary,
            fontSize: 11.5,
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
      ModuleLessonState.completed => Icon(
        Icons.check_circle_rounded,
        color: palette.success,
        size: 22,
      ),
      ModuleLessonState.locked => Icon(
        Icons.lock_rounded,
        color: palette.textMuted,
        size: 21,
      ),
      ModuleLessonState.available => null,
    };

    return Material(
      color: playing ? palette.primarySoft : context.colors.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppRadius.md),
        side: playing
            ? BorderSide.none
            : BorderSide(color: palette.border.withValues(alpha: 0.8)),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: playing ? null : onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(
            horizontal: AppSpacing.md,
            vertical: 13,
          ),
          child: Row(
            children: [
              CircleAvatar(
                radius: 13,
                backgroundColor: circleBg,
                child: state == ModuleLessonState.completed
                    ? Icon(Icons.check_rounded, size: 15, color: circleFg)
                    : Text(
                        '$number',
                        style: context.text.labelMedium?.copyWith(
                          color: circleFg,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
              ),
              const SizedBox(width: AppSpacing.md),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      lesson.title,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: context.text.titleSmall?.copyWith(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                        color: palette.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Row(
                      children: [
                        Icon(
                          Icons.play_circle_fill_rounded,
                          size: 15,
                          color: palette.textSecondary,
                        ),
                        const SizedBox(width: 5),
                        Text(
                          Formatters.clock(lesson.durationSeconds),
                          style: context.text.labelSmall?.copyWith(
                            fontSize: 11.5,
                            color: palette.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              if (trailing != null) ...[
                const SizedBox(width: AppSpacing.xs),
                trailing,
              ],
            ],
          ),
        ),
      ),
    );
  }
}
