import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/theme/app_palette.dart';
import '../../../../domain/entities/app_settings.dart';
import '../../../controllers/settings_controller.dart';

extension ThemePreferenceLabel on AppThemePreference {
  String get label => switch (this) {
    AppThemePreference.system => 'System default',
    AppThemePreference.light => 'Light',
    AppThemePreference.dark => 'Dark',
  };

  IconData get icon => switch (this) {
    AppThemePreference.system => Icons.brightness_auto_rounded,
    AppThemePreference.light => Icons.light_mode_rounded,
    AppThemePreference.dark => Icons.dark_mode_rounded,
  };
}

Future<void> showThemeSheet(BuildContext context, WidgetRef ref) {
  return _showOptions<AppThemePreference>(
    context: context,
    title: 'Appearance',
    options: AppThemePreference.values,
    selected: ref.read(settingsControllerProvider).theme,
    label: (t) => t.label,
    icon: (t) => t.icon,
    onSelected: ref.read(settingsControllerProvider.notifier).setTheme,
  );
}

Future<void> showLanguageSheet(BuildContext context, WidgetRef ref) {
  return _showOptions<AppLanguage>(
    context: context,
    title: 'Language',
    options: AppLanguage.values,
    selected: ref.read(settingsControllerProvider).language,
    label: (l) => l.label,
    icon: (_) => Icons.translate_rounded,
    onSelected: ref.read(settingsControllerProvider.notifier).setLanguage,
  );
}

Future<void> _showOptions<T>({
  required BuildContext context,
  required String title,
  required List<T> options,
  required T selected,
  required String Function(T) label,
  required IconData Function(T) icon,
  required ValueChanged<T> onSelected,
}) {
  return showModalBottomSheet<void>(
    context: context,
    builder: (context) => SafeArea(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(
              AppSpacing.page,
              0,
              AppSpacing.page,
              AppSpacing.sm,
            ),
            child: Text(title, style: context.text.titleLarge),
          ),
          for (final o in options)
            ListTile(
              leading: Icon(icon(o)),
              title: Text(label(o)),
              trailing: o == selected
                  ? Icon(
                      Icons.check_circle_rounded,
                      color: context.colors.primary,
                    )
                  : null,
              onTap: () {
                onSelected(o);
                Navigator.pop(context);
              },
            ),
          const SizedBox(height: AppSpacing.sm),
        ],
      ),
    ),
  );
}

Future<bool> confirmAction(
  BuildContext context, {
  required String title,
  required String message,
  required String confirmLabel,
  bool destructive = false,
}) async {
  final result = await showDialog<bool>(
    context: context,
    builder: (context) => AlertDialog(
      title: Text(title),
      content: Text(message),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context, false),
          child: const Text('Cancel'),
        ),
        TextButton(
          onPressed: () => Navigator.pop(context, true),
          style: destructive
              ? TextButton.styleFrom(foregroundColor: context.palette.error)
              : null,
          child: Text(confirmLabel),
        ),
      ],
    ),
  );
  return result ?? false;
}
