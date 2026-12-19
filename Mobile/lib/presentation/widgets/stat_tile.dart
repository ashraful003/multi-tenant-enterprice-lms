import 'package:flutter/material.dart';

import '../../core/theme/app_dimensions.dart';
import '../../core/theme/app_palette.dart';
import '../../core/widgets/common_widgets.dart';

class StatTile extends StatelessWidget {
  const StatTile({
    super.key,
    required this.icon,
    required this.value,
    required this.label,
    required this.color,
    this.horizontal = false,
  });

  final IconData icon;
  final String value;
  final String label;
  final Color color;
  final bool horizontal;

  @override
  Widget build(BuildContext context) {
    final bg = color.withValues(alpha: context.isDark ? 0.14 : 0.08);
    final valueText = Text(
      value,
      style: context.text.titleLarge,
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
    );
    final labelText = Text(
      label,
      style: context.text.bodySmall,
      maxLines: 2,
      overflow: TextOverflow.ellipsis,
      textAlign: horizontal ? TextAlign.start : TextAlign.center,
    );

    return Container(
      padding: const EdgeInsets.all(AppSpacing.sm),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(AppRadius.lg),
      ),
      child: horizontal
          ? Row(
              children: [
                IconBadge(
                  icon: icon,
                  color: color,
                  size: 40,
                  background: color.withValues(alpha: 0.16),
                ),
                const SizedBox(width: AppSpacing.sm),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [valueText, labelText],
                  ),
                ),
              ],
            )
          : Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(icon, color: color, size: 26),
                const SizedBox(height: AppSpacing.xs),
                valueText,
                labelText,
              ],
            ),
    );
  }
}
