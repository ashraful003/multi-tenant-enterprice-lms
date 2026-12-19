import 'package:flutter/material.dart';

import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/theme/app_palette.dart';

class LessonBottomBar extends StatelessWidget {
  const LessonBottomBar({
    super.key,
    required this.primaryLabel,
    required this.busy,
    this.onPrimary,
    this.onPrevious,
    this.primaryArrow,
    this.previousLabel = 'Previous',
    this.previousIcon = Icons.arrow_back_rounded,
  });

  final String primaryLabel;
  final bool busy;

  final VoidCallback? onPrimary;
  final VoidCallback? onPrevious;

  final bool? primaryArrow;

  final String previousLabel;
  final IconData previousIcon;

  static const nextLabel = 'Next Lesson';
  static const _height = 50.0;

  @override
  Widget build(BuildContext context) {
    final primary = context.colors.primary;
    final isNext = primaryArrow ?? primaryLabel == nextLabel;
    final shape = RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(AppRadius.sm),
    );
    final textStyle = context.text.titleSmall?.copyWith(
      fontSize: 15.5,
      fontWeight: FontWeight.w500,
    );

    return ColoredBox(
      color: Theme.of(context).scaffoldBackgroundColor,
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(
            AppSpacing.page,
            AppSpacing.xs,
            AppSpacing.page,
            AppSpacing.sm,
          ),
          child: Center(
            heightFactor: 1,
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 720),
              child: Row(
                children: [
                  Expanded(
                    child: SizedBox(
                      height: _height,
                      child: OutlinedButton(
                        onPressed: onPrevious,
                        style: OutlinedButton.styleFrom(
                          foregroundColor: primary,
                          backgroundColor: context.colors.surface,
                          side: BorderSide(
                            color: primary.withValues(
                              alpha: onPrevious == null ? 0.2 : 0.45,
                            ),
                            width: 1.2,
                          ),
                          shape: shape,
                          textStyle: textStyle,
                          padding: const EdgeInsets.symmetric(horizontal: 8),
                        ),
                        child: _Label(
                          text: previousLabel,
                          leading: previousIcon,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: AppSpacing.sm),
                  Expanded(
                    child: SizedBox(
                      height: _height,
                      child: FilledButton(
                        onPressed: busy ? null : onPrimary,
                        style: FilledButton.styleFrom(
                          backgroundColor: primary,
                          foregroundColor: Colors.white,
                          disabledBackgroundColor: busy ? primary : null,
                          shape: shape,
                          textStyle: textStyle,
                          padding: const EdgeInsets.symmetric(horizontal: 8),
                        ),
                        child: busy
                            ? const SizedBox.square(
                                dimension: 22,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2.4,
                                  color: Colors.white,
                                ),
                              )
                            : _Label(
                                text: primaryLabel,
                                leading: isNext
                                    ? null
                                    : Icons.check_circle_rounded,
                                trailing: isNext
                                    ? Icons.arrow_forward_rounded
                                    : null,
                              ),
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

class _Label extends StatelessWidget {
  const _Label({required this.text, this.leading, this.trailing});

  final String text;
  final IconData? leading;
  final IconData? trailing;

  @override
  Widget build(BuildContext context) {
    return FittedBox(
      fit: BoxFit.scaleDown,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (leading != null) ...[
            Icon(leading, size: 22),
            const SizedBox(width: 10),
          ],
          Text(text, maxLines: 1),
          if (trailing != null) ...[
            const SizedBox(width: 10),
            Icon(trailing, size: 22),
          ],
        ],
      ),
    );
  }
}
