import 'package:flutter/material.dart';

import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/theme/app_palette.dart';

enum AnswerMark { none, correct, wrong }

class AnswerOption extends StatelessWidget {
  const AnswerOption({
    super.key,
    required this.letter,
    required this.text,
    required this.selected,
    this.onTap,
    this.mark = AnswerMark.none,
  });

  final String letter;
  final String text;
  final bool selected;

  final VoidCallback? onTap;
  final AnswerMark mark;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final primary = context.colors.primary;

    final (Color accent, Color bg, bool highlighted) = switch (mark) {
      AnswerMark.correct => (palette.success, palette.successSoft, true),
      AnswerMark.wrong => (palette.error, palette.errorSoft, true),
      AnswerMark.none when selected => (
        primary,
        palette.primarySoft.withValues(alpha: 0.7),
        true,
      ),
      AnswerMark.none => (palette.border, context.colors.surface, false),
    };

    final IconData? markIcon = switch (mark) {
      AnswerMark.correct => Icons.check_rounded,
      AnswerMark.wrong => Icons.close_rounded,
      AnswerMark.none => selected ? Icons.check_rounded : null,
    };

    return Semantics(
      button: onTap != null,
      selected: selected,
      label: 'Option $letter: $text',
      child: AnimatedContainer(
        duration: AppDurations.fast,
        decoration: BoxDecoration(
          color: bg,
          borderRadius: BorderRadius.circular(AppRadius.md),
          border: Border.all(
            color: highlighted ? accent : palette.border,
            width: highlighted ? 1.4 : 1,
          ),
        ),
        child: Material(
          type: MaterialType.transparency,
          child: InkWell(
            borderRadius: BorderRadius.circular(AppRadius.md),
            onTap: onTap,
            child: Padding(
              padding: const EdgeInsets.symmetric(
                horizontal: AppSpacing.md,
                vertical: 13,
              ),
              child: Row(
                children: [
                  AnimatedContainer(
                    duration: AppDurations.fast,
                    width: 22,
                    height: 22,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: markIcon != null ? accent : Colors.transparent,
                      border: markIcon != null
                          ? null
                          : Border.all(color: palette.textMuted, width: 1.6),
                    ),
                    child: markIcon == null
                        ? null
                        : Icon(markIcon, size: 15, color: Colors.white),
                  ),
                  const SizedBox(width: AppSpacing.md),
                  Expanded(
                    child: Text.rich(
                      TextSpan(
                        children: [
                          TextSpan(
                            text: '$letter. ',
                            style: TextStyle(
                              color: highlighted ? accent : null,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          TextSpan(text: text),
                        ],
                      ),
                      style: context.text.bodyMedium?.copyWith(
                        fontSize: 14,
                        color: palette.textPrimary,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
