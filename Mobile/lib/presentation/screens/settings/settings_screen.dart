import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_constants.dart';
import '../../../core/errors/error_handler.dart';
import '../../../core/routes/app_routes.dart';
import '../../../core/theme/app_dimensions.dart';
import '../../../core/theme/app_palette.dart';
import '../../../core/utils/formatters.dart';
import '../../../core/utils/snackbar_utils.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../domain/entities/app_settings.dart';
import '../../../domain/entities/user.dart';
import '../../controllers/auth_controller.dart';
import '../../controllers/settings_controller.dart';
import '../../widgets/app_header.dart';
import '../../widgets/handwritten.dart';
import '../../widgets/user_avatar.dart';
import '../home/widgets/home_header.dart';
import 'widgets/preference_sheets.dart';
import 'widgets/settings_section.dart';
import 'widgets/settings_tiles.dart';

class SettingsScreen extends ConsumerWidget {
  const SettingsScreen({super.key});

  Future<void> _logout(BuildContext context, WidgetRef ref) async {
    final ok = await confirmAction(
      context,
      title: 'Log out?',
      message:
          'You can sign back in any time. Your progress stays saved on '
          'this device.',
      confirmLabel: 'Log Out',
      destructive: true,
    );
    if (ok) await ref.read(authControllerProvider.notifier).logout();
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final settings = ref.watch(settingsControllerProvider);
    final controller = ref.read(settingsControllerProvider.notifier);
    final user = ref.watch(currentUserProvider);
    final learning = settings.learningPreferences;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    const gap = SizedBox(height: AppSpacing.sm);

    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: ListView(
          padding: const EdgeInsets.only(bottom: AppSpacing.xl),
          children: [
            ResponsiveCenter(
              maxWidth: 760,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const SizedBox(height: AppSpacing.xs),
                  const HomeHeader(),
                  const SizedBox(height: AppSpacing.md),
                  const PageTitle(
                    title: 'Settings',
                    subtitle:
                        'Manage your account, app preferences, and support.',
                  ),
                  if (user != null) ...[_ProfileCard(user: user), gap],
                  SettingsSection(
                    title: 'Account',
                    subtitle: 'Manage your personal and account details.',
                    icon: Icons.person_rounded,
                    children: [
                      SettingsRow(
                        icon: Icons.lock_outline_rounded,
                        title: 'Change Password',
                        onTap: () => context.push(AppRoutes.changePassword),
                      ),
                      SettingsRow(
                        icon: Icons.apartment_rounded,
                        title: 'Linked Organization',
                        onTap: user == null
                            ? null
                            : () => showOrganizationSheet(context, user),
                      ),
                      SettingsRow(
                        icon: Icons.language_rounded,
                        title: 'Language',
                        value: settings.language.label,
                        onTap: () => showLanguageSheet(context, ref),
                      ),
                    ],
                  ),
                  gap,
                  SettingsSection(
                    title: 'Preferences',
                    subtitle: 'Customize your learning experience.',
                    icon: Icons.settings_rounded,
                    children: [
                      SettingsSwitchRow(
                        icon: Icons.notifications_none_rounded,
                        title: 'Push Notifications',
                        value: settings.notificationsEnabled,
                        onChanged: controller.setNotificationsEnabled,
                      ),
                      SettingsSwitchRow(
                        icon: Icons.wifi_rounded,
                        title: 'Download over Wi-Fi only',
                        value: learning.downloadOverWifiOnly,
                        onChanged: (v) => controller.updateLearningPreferences(
                          learning.copyWith(downloadOverWifiOnly: v),
                        ),
                      ),
                      SettingsSwitchRow(
                        icon: Icons.download_rounded,
                        title: 'Auto-delete watched offline content',
                        value: learning.autoDeleteWatchedOffline,
                        onChanged: (v) => controller.updateLearningPreferences(
                          learning.copyWith(autoDeleteWatchedOffline: v),
                        ),
                      ),
                      SettingsSwitchRow(
                        icon: Icons.dark_mode_outlined,
                        title: 'Dark Mode',
                        value: isDark,
                        onChanged: (v) => controller.setTheme(
                          v
                              ? AppThemePreference.dark
                              : AppThemePreference.light,
                        ),
                      ),
                      SettingsRow(
                        icon: Icons.accessibility_new_rounded,
                        title: 'Accessibility',
                        onTap: () => showAccessibilitySheet(context),
                      ),
                    ],
                  ),
                  gap,
                  SettingsSection(
                    title: 'Privacy & Security',
                    subtitle: 'Control your data and keep your account secure.',
                    icon: Icons.verified_user_rounded,
                    children: [
                      SettingsRow(
                        icon: Icons.shield_outlined,
                        title: 'Privacy Settings',
                        onTap: () => showPrivacySheet(context),
                      ),
                      SettingsRow(
                        icon: Icons.devices_outlined,
                        title: 'Device Sessions',
                        onTap: () => showSessionsSheet(
                          context,
                          user: user,
                          onLogout: () => _logout(context, ref),
                        ),
                      ),
                      SettingsRow(
                        icon: Icons.key_outlined,
                        title: 'App Permissions',
                        onTap: () => showPermissionsSheet(context),
                      ),
                    ],
                  ),
                  gap,
                  SettingsSection(
                    title: 'Help & Support',
                    subtitle: 'Get help and learn more about Proshikhon.',
                    icon: Icons.help_rounded,
                    children: [
                      SettingsRow(
                        icon: Icons.menu_book_outlined,
                        title: 'Help Center',
                        onTap: () =>
                            context.push(AppRoutes.info(InfoPage.help)),
                      ),
                      SettingsRow(
                        icon: Icons.chat_bubble_outline_rounded,
                        title: 'Contact Support',
                        onTap: () => showContactSheet(context),
                      ),
                      SettingsRow(
                        icon: Icons.description_outlined,
                        title: 'FAQ',
                        onTap: () => context.push(AppRoutes.info(InfoPage.faq)),
                      ),
                      SettingsRow(
                        icon: Icons.info_outline_rounded,
                        title: 'About ${AppConstants.appName}',
                        onTap: () =>
                            context.push(AppRoutes.info(InfoPage.about)),
                      ),
                    ],
                  ),
                  const SizedBox(height: AppSpacing.md),
                  _LogoutButton(onPressed: () => _logout(context, ref)),
                  const SizedBox(height: AppSpacing.xs),
                  Text(
                    'Version ${AppConstants.appVersion}',
                    style: context.text.bodySmall,
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: AppSpacing.md),
                  const _GrowBanner(),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ProfileCard extends StatelessWidget {
  const _ProfileCard({required this.user});

  final AppUser user;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final primary = context.colors.primary;

    return Container(
      padding: const EdgeInsets.all(AppSpacing.sm),
      decoration: BoxDecoration(
        color: context.colors.surface,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: palette.border),
        boxShadow: [
          BoxShadow(
            color: palette.shadow,
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: LayoutBuilder(
        builder: (context, c) {
          final s = (c.maxWidth / 370).clamp(0.8, 1.0);
          return Row(
            children: [
              Container(
                width: 76 * s,
                height: 76 * s,
                padding: EdgeInsets.all(4 * s),
                decoration: BoxDecoration(
                  color: palette.primarySoft,
                  shape: BoxShape.circle,
                ),
                child: UserAvatar(
                  name: user.fullName,
                  colorIndex: user.avatarColorIndex,
                  photo: user.photo,
                  size: 68 * s,
                ),
              ),
              const SizedBox(width: AppSpacing.sm),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    FittedBox(
                      fit: BoxFit.scaleDown,
                      alignment: Alignment.centerLeft,
                      child: Text(
                        user.fullName,
                        maxLines: 1,
                        style: context.text.titleLarge?.copyWith(
                          fontSize: 18,
                          fontWeight: FontWeight.w800,
                          height: 1.15,
                        ),
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      user.role.label,
                      style: context.text.bodySmall?.copyWith(
                        fontSize: 13.5,
                        color: palette.textSecondary,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Row(
                      children: [
                        Icon(
                          Icons.apartment_rounded,
                          size: 18,
                          color: palette.textPrimary,
                        ),
                        const SizedBox(width: 6),
                        Expanded(
                          child: Text(
                            user.organization,
                            maxLines: 2,
                            style: context.text.bodySmall?.copyWith(
                              fontSize: 13.5,
                              color: palette.textPrimary,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Learning today for a brighter tomorrow.',
                      style: context.text.bodySmall?.copyWith(
                        fontSize: 12.5,
                        color: primary,
                      ),
                    ),
                  ],
                ),
              ),
              SizedBox(width: AppSpacing.xs * s),
              Material(
                color: palette.primarySoft,
                shape: const CircleBorder(),
                child: InkWell(
                  customBorder: const CircleBorder(),
                  onTap: () => context.push(AppRoutes.editProfile),
                  child: Tooltip(
                    message: 'Edit profile',
                    child: SizedBox.square(
                      dimension: 42 * s,
                      child: Icon(
                        Icons.arrow_forward_ios_rounded,
                        size: 18 * s,
                        color: primary,
                      ),
                    ),
                  ),
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}

class _LogoutButton extends StatelessWidget {
  const _LogoutButton({required this.onPressed});

  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final error = context.palette.error;
    return OutlinedButton.icon(
      onPressed: onPressed,
      icon: const Icon(Icons.logout_rounded, size: 20),
      label: const Text('Log Out'),
      style: OutlinedButton.styleFrom(
        minimumSize: const Size.fromHeight(46),
        foregroundColor: error,
        backgroundColor: context.colors.surface,
        side: BorderSide(color: error.withValues(alpha: 0.7)),
        textStyle: context.text.labelLarge?.copyWith(
          fontWeight: FontWeight.w600,
        ),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadius.sm),
        ),
      ),
    );
  }
}

class _GrowBanner extends StatelessWidget {
  const _GrowBanner();

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    return Container(
      padding: const EdgeInsets.fromLTRB(
        AppSpacing.xs,
        AppSpacing.sm,
        AppSpacing.sm,
        AppSpacing.sm,
      ),
      decoration: BoxDecoration(
        color: palette.primarySoft.withValues(alpha: 0.7),
        borderRadius: BorderRadius.circular(AppRadius.lg),
      ),
      child: Row(
        children: [
          const SizedBox(
            width: 64,
            height: 56,
            child: CustomPaint(painter: _SproutPainter()),
          ),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Keep learning, keep growing.',
                  style: context.text.titleSmall?.copyWith(
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  'A brighter tomorrow is always within your reach.',
                  style: context.text.bodySmall?.copyWith(
                    fontSize: 12.5,
                    color: palette.textPrimary,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: AppSpacing.xs),
          const HandwrittenNote(
            'Learn Today\nAnywhere',
            fontSize: 12,
            underline: true,
            angle: -0.14,
          ),
        ],
      ),
    );
  }
}

class _SproutPainter extends CustomPainter {
  const _SproutPainter();

  static const _leafLight = Color(0xFF8BD66B);
  static const _leafDark = Color(0xFF3FA34D);
  static const _soil = Color(0xFF7A5536);
  static const _glow = Color(0xFFFFF4C2);

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    canvas.drawCircle(
      Offset(w * 0.5, h * 0.42),
      w * 0.36,
      Paint()
        ..shader = RadialGradient(colors: [_glow, _glow.withValues(alpha: 0)])
            .createShader(
              Rect.fromCircle(
                center: Offset(w * 0.5, h * 0.42),
                radius: w * 0.36,
              ),
            ),
    );
    canvas.drawPath(
      Path()
        ..moveTo(w * 0.5, h * 0.86)
        ..quadraticBezierTo(w * 0.47, h * 0.6, w * 0.52, h * 0.38),
      Paint()
        ..color = _leafDark
        ..style = PaintingStyle.stroke
        ..strokeWidth = w * 0.045
        ..strokeCap = StrokeCap.round,
    );
    Path leaf(Offset base, Offset tip, double bulge) {
      final mid = Offset((base.dx + tip.dx) / 2, (base.dy + tip.dy) / 2);
      final n = Offset(-(tip.dy - base.dy), tip.dx - base.dx) * bulge;
      return Path()
        ..moveTo(base.dx, base.dy)
        ..quadraticBezierTo(mid.dx + n.dx, mid.dy + n.dy, tip.dx, tip.dy)
        ..quadraticBezierTo(mid.dx - n.dx, mid.dy - n.dy, base.dx, base.dy);
    }

    final paintLeaf = Paint()
      ..shader = const LinearGradient(
        colors: [_leafLight, _leafDark],
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
      ).createShader(Offset.zero & size);
    canvas
      ..drawPath(
        leaf(Offset(w * 0.5, h * 0.5), Offset(w * 0.2, h * 0.28), 0.32),
        paintLeaf,
      )
      ..drawPath(
        leaf(Offset(w * 0.52, h * 0.4), Offset(w * 0.84, h * 0.14), -0.32),
        paintLeaf,
      );
    canvas.drawPath(
      Path()
        ..moveTo(w * 0.14, h * 0.96)
        ..quadraticBezierTo(w * 0.5, h * 0.7, w * 0.86, h * 0.96)
        ..close(),
      Paint()..color = _soil,
    );
  }

  @override
  bool shouldRepaint(_SproutPainter oldDelegate) => false;
}

Future<void> _sheet(
  BuildContext context, {
  required String title,
  String? subtitle,
  required List<Widget> Function(BuildContext) children,
}) {
  return showModalBottomSheet<void>(
    context: context,
    showDragHandle: true,
    isScrollControlled: true,
    builder: (sheet) => SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(
          AppSpacing.page,
          0,
          AppSpacing.page,
          AppSpacing.lg,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(title, style: sheet.text.titleLarge),
            if (subtitle != null) ...[
              const SizedBox(height: 2),
              Text(subtitle, style: sheet.text.bodySmall),
            ],
            const SizedBox(height: AppSpacing.md),
            ...children(sheet),
          ],
        ),
      ),
    ),
  );
}

Future<void> showOrganizationSheet(BuildContext context, AppUser user) {
  return _sheet(
    context,
    title: 'Linked Organization',
    subtitle: 'Your account belongs to this organization.',
    children: (sheet) => [
      for (final (icon, label, value) in [
        (Icons.apartment_rounded, 'Organization', user.organization),
        if (user.department.isNotEmpty)
          (Icons.account_tree_outlined, 'Department', user.department),
        if (user.jobTitle.isNotEmpty)
          (Icons.work_outline_rounded, 'Job title', user.jobTitle),
        (Icons.badge_outlined, 'Role', user.role.label),
        (Icons.event_outlined, 'Member since', Formatters.date(user.createdAt)),
      ])
        InfoRow(icon: icon, label: label, value: value),
      const SizedBox(height: AppSpacing.sm),
      Text(
        'To move to another organization, contact your administrator.',
        style: sheet.text.bodySmall,
      ),
    ],
  );
}

Future<void> showAccessibilitySheet(BuildContext context) {
  const sizes = [(100, 'Default'), (115, 'Large'), (130, 'Extra Large')];
  return showModalBottomSheet<void>(
    context: context,
    showDragHandle: true,
    builder: (_) => Consumer(
      builder: (sheet, ref, _) {
        final learning = ref
            .watch(settingsControllerProvider)
            .learningPreferences;
        final controller = ref.read(settingsControllerProvider.notifier);
        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(
              AppSpacing.page,
              0,
              AppSpacing.page,
              AppSpacing.lg,
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text('Accessibility', style: sheet.text.titleLarge),
                const SizedBox(height: 2),
                Text(
                  'Text size across the app. Your phone’s own text size '
                  'setting is applied too.',
                  style: sheet.text.bodySmall,
                ),
                const SizedBox(height: AppSpacing.sm),
                RadioGroup<int>(
                  groupValue: learning.textScalePercent,
                  onChanged: (v) {
                    if (v == null) return;
                    controller.updateLearningPreferences(
                      learning.copyWith(textScalePercent: v),
                    );
                  },
                  child: Column(
                    children: [
                      for (final (value, label) in sizes)
                        RadioListTile<int>(
                          value: value,
                          contentPadding: EdgeInsets.zero,
                          title: Text(label),
                          subtitle: Text('$value%'),
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        );
      },
    ),
  );
}

Future<void> showPrivacySheet(BuildContext context) {
  return showModalBottomSheet<void>(
    context: context,
    showDragHandle: true,
    isScrollControlled: true,
    builder: (_) => Consumer(
      builder: (sheet, ref, _) {
        final settings = ref.watch(settingsControllerProvider);
        final controller = ref.read(settingsControllerProvider.notifier);
        final learning = settings.learningPreferences;
        return SafeArea(
          child: SingleChildScrollView(
            padding: const EdgeInsets.only(bottom: AppSpacing.md),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: AppSpacing.page,
                  ),
                  child: Text('Privacy Settings', style: sheet.text.titleLarge),
                ),
                const SizedBox(height: AppSpacing.xs),
                SettingsSwitchTile(
                  icon: Icons.phonelink_lock_outlined,
                  title: 'Remember login',
                  subtitle: 'Stay signed in on this device',
                  value: settings.rememberLogin,
                  onChanged: controller.setRememberLogin,
                ),
                SettingsSwitchTile(
                  icon: Icons.recommend_outlined,
                  title: 'Course recommendations',
                  subtitle: 'Suggest courses from your activity',
                  value: learning.courseRecommendations,
                  onChanged: (v) => controller.updateLearningPreferences(
                    learning.copyWith(courseRecommendations: v),
                  ),
                ),
                SettingsTile(
                  icon: Icons.privacy_tip_outlined,
                  title: 'Privacy Policy',
                  onTap: () => sheet.push(AppRoutes.info(InfoPage.privacy)),
                ),
                SettingsTile(
                  icon: Icons.gavel_rounded,
                  title: 'Terms & Conditions',
                  onTap: () => sheet.push(AppRoutes.info(InfoPage.terms)),
                ),
                SettingsTile(
                  icon: Icons.delete_sweep_outlined,
                  title: 'Clear local data',
                  color: sheet.palette.error,
                  onTap: () => _clearData(sheet, ref),
                ),
              ],
            ),
          ),
        );
      },
    ),
  );
}

Future<void> _clearData(BuildContext context, WidgetRef ref) async {
  final ok = await confirmAction(
    context,
    title: 'Clear local data?',
    message:
        'This removes all accounts, progress, bookmarks and certificates '
        'stored on this device and restores the demo catalogue. This '
        'cannot be undone.',
    confirmLabel: 'Clear Data',
    destructive: true,
  );
  if (!ok) return;
  try {
    await ref.read(settingsControllerProvider.notifier).clearAllLocalData();
    if (context.mounted) {
      context.showSnack('Local data cleared', type: SnackType.success);
    }
  } catch (e) {
    if (context.mounted) {
      context.showSnack(messageFromError(e), type: SnackType.error);
    }
  }
}

Future<void> showSessionsSheet(
  BuildContext context, {
  required AppUser? user,
  required VoidCallback onLogout,
}) {
  return _sheet(
    context,
    title: 'Device Sessions',
    subtitle: 'Devices where your account is signed in.',
    children: (sheet) => [
      Container(
        padding: const EdgeInsets.all(AppSpacing.sm),
        decoration: BoxDecoration(
          color: sheet.palette.primarySoft.withValues(alpha: 0.6),
          borderRadius: BorderRadius.circular(AppRadius.md),
        ),
        child: Row(
          children: [
            Icon(Icons.smartphone_rounded, color: sheet.colors.primary),
            const SizedBox(width: AppSpacing.sm),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('This device', style: sheet.text.titleSmall),
                  Text(
                    user == null ? 'Active now' : 'Active now · ${user.email}',
                    style: sheet.text.bodySmall,
                  ),
                ],
              ),
            ),
            StatusPill(
              label: 'Current',
              color: sheet.palette.success,
              background: sheet.palette.successSoft,
            ),
          ],
        ),
      ),
      const SizedBox(height: AppSpacing.md),
      OutlinedButton.icon(
        onPressed: () {
          Navigator.pop(sheet);
          onLogout();
        },
        icon: const Icon(Icons.logout_rounded),
        label: const Text('Log out of this device'),
        style: OutlinedButton.styleFrom(
          foregroundColor: sheet.palette.error,
          side: BorderSide(color: sheet.palette.error.withValues(alpha: 0.5)),
        ),
      ),
    ],
  );
}

Future<void> showPermissionsSheet(BuildContext context) {
  return showModalBottomSheet<void>(
    context: context,
    showDragHandle: true,
    builder: (_) => Consumer(
      builder: (sheet, ref, _) {
        final settings = ref.watch(settingsControllerProvider);
        final controller = ref.read(settingsControllerProvider.notifier);
        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.only(bottom: AppSpacing.md),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: AppSpacing.page,
                  ),
                  child: Text('App Permissions', style: sheet.text.titleLarge),
                ),
                const SizedBox(height: AppSpacing.xs),
                SettingsSwitchTile(
                  icon: Icons.notifications_none_rounded,
                  title: 'Notifications',
                  subtitle: 'Course reminders and updates',
                  value: settings.notificationsEnabled,
                  onChanged: controller.setNotificationsEnabled,
                ),
                const SettingsTile(
                  icon: Icons.sd_storage_outlined,
                  title: 'Storage',
                  value: 'Allowed',
                  showChevron: false,
                ),
                SettingsTile(
                  icon: Icons.wifi_rounded,
                  title: 'Network',
                  value: settings.learningPreferences.downloadOverWifiOnly
                      ? 'Wi-Fi only'
                      : 'Any network',
                  showChevron: false,
                ),
              ],
            ),
          ),
        );
      },
    ),
  );
}

Future<void> showContactSheet(BuildContext context) {
  return _sheet(
    context,
    title: 'Contact Support',
    subtitle: 'We usually reply within one working day.',
    children: (sheet) => [
      Container(
        padding: const EdgeInsets.all(AppSpacing.sm),
        decoration: BoxDecoration(
          color: sheet.palette.primarySoft.withValues(alpha: 0.6),
          borderRadius: BorderRadius.circular(AppRadius.md),
        ),
        child: Row(
          children: [
            Icon(Icons.mail_outline_rounded, color: sheet.colors.primary),
            const SizedBox(width: AppSpacing.sm),
            Expanded(
              child: Text(
                AppConstants.supportEmail,
                style: sheet.text.titleSmall,
              ),
            ),
            TextButton.icon(
              onPressed: () async {
                await Clipboard.setData(
                  const ClipboardData(text: AppConstants.supportEmail),
                );
                if (sheet.mounted) {
                  sheet.showSnack('Email copied', type: SnackType.success);
                }
              },
              icon: const Icon(Icons.copy_rounded, size: 18),
              label: const Text('Copy'),
            ),
          ],
        ),
      ),
      const SizedBox(height: AppSpacing.sm),
      Text(
        'Include your name and organization so we can help faster.',
        style: sheet.text.bodySmall,
      ),
    ],
  );
}
