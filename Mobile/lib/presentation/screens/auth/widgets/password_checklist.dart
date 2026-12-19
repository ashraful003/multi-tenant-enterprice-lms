import 'package:flutter/material.dart';

import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/theme/app_palette.dart';
import '../../../../core/utils/validators.dart';

class PasswordChecklist extends StatelessWidget {
  const PasswordChecklist({super.key, required this.password});

  final String password;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final score = PasswordRules.score(password);
    final (label, color) = switch (score) {
      0 => ('Too weak', palette.textMuted),
      1 => ('Weak', palette.error),
      2 => ('Fair', palette.warning),
      3 => ('Good', context.colors.primary),
      _ => ('Strong', palette.success),
    };

    Widget rule(bool ok, String text) => Padding(
      padding: const EdgeInsets.only(top: 6),
      child: Row(
        children: [
          AnimatedSwitcher(
            duration: AppDurations.fast,
            child: Icon(
              ok ? Icons.check_circle_rounded : Icons.radio_button_unchecked,
              key: ValueKey(ok),
              size: 18,
              color: ok ? palette.success : palette.textMuted,
            ),
          ),
          const SizedBox(width: AppSpacing.xs),
          Expanded(child: Text(text, style: context.text.bodySmall)),
        ],
      ),
    );

    return Container(
      padding: const EdgeInsets.all(AppSpacing.sm),
      decoration: BoxDecoration(
        color: palette.surfaceAlt,
        borderRadius: BorderRadius.circular(AppRadius.md),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Text('Password strength', style: context.text.labelMedium),
              const Spacer(),
              Text(
                label,
                style: context.text.labelMedium?.copyWith(color: color),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Row(
            children: [
              for (var i = 0; i < 4; i++) ...[
                if (i > 0) const SizedBox(width: 4),
                Expanded(
                  child: AnimatedContainer(
                    duration: AppDurations.medium,
                    height: 5,
                    decoration: BoxDecoration(
                      color: i < score ? color : palette.border,
                      borderRadius: BorderRadius.circular(AppRadius.pill),
                    ),
                  ),
                ),
              ],
            ],
          ),
          rule(PasswordRules.hasMinLength(password), 'At least 8 characters'),
          rule(
            PasswordRules.hasUpper(password) &&
                PasswordRules.hasLower(password),
            'Upper and lower case letters',
          ),
          rule(PasswordRules.hasDigit(password), 'At least one number (0-9)'),
          rule(
            PasswordRules.hasSpecial(password),
            'A special character (recommended)',
          ),
        ],
      ),
    );
  }
}
