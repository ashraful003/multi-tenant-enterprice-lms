import 'package:flutter/material.dart';

import '../theme/app_dimensions.dart';
import '../theme/app_palette.dart';

enum AppButtonVariant { primary, outline, soft, danger, text }

class AppButton extends StatelessWidget {
  const AppButton({
    super.key,
    required this.label,
    this.onPressed,
    this.variant = AppButtonVariant.primary,
    this.icon,
    this.trailingIcon,
    this.isLoading = false,
    this.expand = true,
    this.compact = false,
    this.height,
  });

  const AppButton.cta({
    super.key,
    required this.label,
    this.onPressed,
    this.isLoading = false,
    this.icon,
    this.height,
  }) : variant = AppButtonVariant.primary,
       trailingIcon = Icons.arrow_forward_rounded,
       expand = true,
       compact = false;

  final String label;
  final VoidCallback? onPressed;
  final AppButtonVariant variant;
  final IconData? icon;
  final IconData? trailingIcon;
  final bool isLoading;
  final bool expand;
  final bool compact;

  final double? height;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final palette = context.palette;
    final buttonHeight =
        height ?? (compact ? AppSizes.buttonHeightSm : AppSizes.buttonHeight);

    final (Color bg, Color fg, BorderSide? side) = switch (variant) {
      AppButtonVariant.primary => (colors.primary, Colors.white, null),
      AppButtonVariant.outline => (
        Colors.transparent,
        colors.primary,
        BorderSide(color: colors.primary.withValues(alpha: 0.55)),
      ),
      AppButtonVariant.soft => (palette.primarySoft, colors.primary, null),
      AppButtonVariant.danger => (
        palette.errorSoft,
        palette.error,
        BorderSide(color: palette.error.withValues(alpha: 0.5)),
      ),
      AppButtonVariant.text => (Colors.transparent, colors.primary, null),
    };

    final textStyle =
        (compact ? context.text.labelMedium : context.text.labelLarge)
            ?.copyWith(color: fg, fontSize: compact ? 13 : 16.5);
    final iconSize = compact ? 18.0 : 22.0;
    final trailingAtEnd = expand && trailingIcon != null;

    final labelRow = Row(
      mainAxisSize: expand && !trailingAtEnd
          ? MainAxisSize.max
          : MainAxisSize.min,
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        if (icon != null) ...[
          Icon(icon, size: iconSize - 2, color: fg),
          const SizedBox(width: AppSpacing.xs),
        ],
        Flexible(
          child: Text(
            label,
            style: textStyle,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
        ),
        if (trailingIcon != null && !trailingAtEnd) ...[
          const SizedBox(width: AppSpacing.xs),
          Icon(trailingIcon, size: iconSize - 2, color: fg),
        ],
      ],
    );

    final Widget child;
    if (isLoading) {
      child = SizedBox(
        width: 22,
        height: 22,
        child: CircularProgressIndicator(strokeWidth: 2.4, color: fg),
      );
    } else if (trailingAtEnd) {
      child = SizedBox(
        width: double.infinity,
        child: Stack(
          alignment: Alignment.center,
          children: [
            Padding(
              padding: EdgeInsets.symmetric(horizontal: iconSize + 8),
              child: labelRow,
            ),
            Positioned(
              right: 0,
              child: Icon(trailingIcon, size: iconSize, color: fg),
            ),
          ],
        ),
      );
    } else {
      child = labelRow;
    }

    final disabled = onPressed == null || isLoading;
    return Opacity(
      opacity: onPressed == null && !isLoading ? 0.5 : 1,
      child: SizedBox(
        height: buttonHeight,
        width: expand ? double.infinity : null,
        child: Material(
          color: bg,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(
              compact ? AppRadius.sm + 2 : AppRadius.md,
            ),
            side: side ?? BorderSide.none,
          ),
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            onTap: disabled ? null : onPressed,
            child: Padding(
              padding: EdgeInsets.symmetric(
                horizontal: compact ? AppSpacing.md : AppSpacing.lg,
              ),
              child: Center(child: child),
            ),
          ),
        ),
      ),
    );
  }
}
