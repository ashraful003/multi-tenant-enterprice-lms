import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/routes/app_routes.dart';
import '../../../core/theme/app_dimensions.dart';
import '../../../core/theme/app_palette.dart';
import '../../../core/utils/formatters.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/state_views.dart';
import '../../../domain/entities/app_settings.dart';
import '../../../domain/entities/user.dart';
import '../../controllers/auth_controller.dart';
import '../../controllers/settings_controller.dart';
import '../../providers/learning_providers.dart';
import '../../widgets/app_header.dart';
import '../../widgets/user_avatar.dart';
import '../settings/widgets/preference_sheets.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  Future<void> _logout(BuildContext context, WidgetRef ref) async {
    final ok = await confirmAction(
      context,
      title: 'Log out?',
      message: 'Your progress stays saved on this device.',
      confirmLabel: 'Log Out',
      destructive: true,
    );
    if (ok) await ref.read(authControllerProvider.notifier).logout();
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(currentUserProvider);
    if (user == null) return const Scaffold(body: LoadingView());

    final summary = ref.watch(learningSummaryProvider).value;
    final settings = ref.watch(settingsControllerProvider);
    final palette = context.palette;
    final primary = context.colors.primary;
    const gap = SizedBox(height: AppSpacing.sm);

    return Scaffold(
      appBar: const _ProfileAppBar(),
      body: ListView(
        padding: const EdgeInsets.only(
          top: AppSpacing.sm,
          bottom: AppSpacing.xl,
        ),
        children: [
          ResponsiveCenter(
            maxWidth: 760,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                _ProfileCard(user: user),
                gap,
                Row(
                  children: [
                    Expanded(
                      child: _StatCard(
                        icon: Icons.check_circle_outline_rounded,
                        value: '${summary?.completed.length ?? 0}',
                        label: 'Completed',
                        color: palette.success,
                        background: palette.successSoft,
                      ),
                    ),
                    const SizedBox(width: AppSpacing.xs),
                    Expanded(
                      child: _StatCard(
                        icon: Icons.play_circle_outline_rounded,
                        value:
                            '${(summary?.inProgress.length ?? 0) + (summary?.notStarted.length ?? 0)}',
                        label: 'In Progress',
                        color: primary,
                        background: palette.primarySoft,
                      ),
                    ),
                    const SizedBox(width: AppSpacing.xs),
                    Expanded(
                      child: _StatCard(
                        icon: Icons.workspace_premium_outlined,
                        value: '${summary?.certificatesCount ?? 0}',
                        label: 'Certificates',
                        color: palette.orange,
                        background: palette.orangeSoft,
                      ),
                    ),
                  ],
                ),
                gap,
                _Section(
                  icon: Icons.person_outline_rounded,
                  title: 'Personal Information',
                  children: [
                    _InfoRow(Icons.mail_outline_rounded, 'Email', user.email),
                    _InfoRow(
                      Icons.phone_outlined,
                      'Phone',
                      user.phone.isEmpty ? '—' : user.phone,
                    ),
                    _InfoRow(
                      Icons.location_on_outlined,
                      'Location',
                      user.location.isEmpty ? '—' : user.location,
                    ),
                    _InfoRow(
                      Icons.calendar_month_outlined,
                      'Member since',
                      Formatters.date(user.createdAt),
                    ),
                  ],
                ),
                gap,
                _Section(
                  icon: Icons.manage_accounts_outlined,
                  title: 'Account',
                  children: [
                    _NavRow(
                      icon: Icons.lock_outline_rounded,
                      title: 'Change Password',
                      onTap: () => context.push(AppRoutes.changePassword),
                    ),
                    _NavRow(
                      icon: Icons.workspace_premium_outlined,
                      title: 'My Certificates',
                      onTap: () => context.push(AppRoutes.certificates),
                    ),
                    _NavRow(
                      icon: Icons.notifications_none_rounded,
                      title: 'Notifications',
                      onTap: () => context.push(AppRoutes.notifications),
                    ),
                  ],
                ),
                gap,
                _Section(
                  icon: Icons.tune_rounded,
                  title: 'Preferences',
                  children: [
                    _NavRow(
                      icon: Icons.language_rounded,
                      title: 'Language',
                      value: settings.language.label,
                      onTap: () => showLanguageSheet(context, ref),
                    ),
                    _NavRow(
                      icon: Icons.dark_mode_outlined,
                      title: 'Theme',
                      value: switch (settings.theme) {
                        AppThemePreference.system => 'System',
                        AppThemePreference.light => 'Light',
                        AppThemePreference.dark => 'Dark',
                      },
                      onTap: () => showThemeSheet(context, ref),
                    ),
                  ],
                ),
                const SizedBox(height: AppSpacing.md),
                _LogoutButton(onPressed: () => _logout(context, ref)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _ProfileAppBar extends StatelessWidget implements PreferredSizeWidget {
  const _ProfileAppBar();

  @override
  Size get preferredSize => const Size.fromHeight(kToolbarHeight + 4);

  @override
  Widget build(BuildContext context) {
    return AppBar(
      backgroundColor: context.colors.surface,
      surfaceTintColor: Colors.transparent,
      titleSpacing: 0,
      leading: IconButton(
        tooltip: 'Back',
        onPressed: () => context.goBack(),
        icon: Icon(
          Icons.arrow_back_ios_new_rounded,
          color: context.colors.primary,
          size: 24,
        ),
      ),
      title: Padding(
        padding: const EdgeInsets.only(left: AppSpacing.lg),
        child: Text(
          'Profile',
          style: context.text.headlineSmall?.copyWith(
            fontWeight: FontWeight.w800,
          ),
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
    final subtitle = [
      if (user.jobTitle.isNotEmpty) user.jobTitle else user.role.label,
      if (user.organization.isNotEmpty) user.organization,
    ].join('  •  ');

    return _Panel(
      padding: const EdgeInsets.all(AppSpacing.sm),
      child: InkWell(
        onTap: () => context.push(AppRoutes.editProfile),
        borderRadius: BorderRadius.circular(AppRadius.md),
        child: LayoutBuilder(
          builder: (context, c) {
            final s = (c.maxWidth / 380).clamp(0.8, 1.0);
            return Row(
              children: [
                UserAvatar(
                  name: user.fullName,
                  colorIndex: user.avatarColorIndex,
                  photo: user.photo,
                  size: 86 * s,
                  ring: true,
                ),
                SizedBox(width: AppSpacing.md * s),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        user.fullName,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: context.text.titleLarge?.copyWith(
                          fontSize: 20 * s,
                          fontWeight: FontWeight.w800,
                          height: 1.15,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        subtitle,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: context.text.bodyMedium?.copyWith(
                          fontSize: 14 * s,
                          color: palette.textSecondary,
                        ),
                      ),
                      SizedBox(height: 8 * s),
                      Container(
                        padding: EdgeInsets.symmetric(
                          horizontal: 12 * s,
                          vertical: 5 * s,
                        ),
                        decoration: BoxDecoration(
                          color: palette.primarySoft,
                          borderRadius: BorderRadius.circular(AppRadius.pill),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              Icons.school_outlined,
                              size: 18 * s,
                              color: primary,
                            ),
                            SizedBox(width: 6 * s),
                            Text(
                              user.role.label,
                              style: context.text.labelLarge?.copyWith(
                                fontSize: 14 * s,
                                color: primary,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                SizedBox(width: AppSpacing.xs * s),
                Tooltip(
                  message: 'Edit profile',
                  child: Container(
                    width: 42 * s,
                    height: 42 * s,
                    decoration: BoxDecoration(
                      color: palette.primarySoft,
                      shape: BoxShape.circle,
                    ),
                    child: Icon(
                      Icons.chevron_right_rounded,
                      color: palette.textPrimary,
                      size: 26 * s,
                    ),
                  ),
                ),
              ],
            );
          },
        ),
      ),
    );
  }
}

class _StatCard extends StatelessWidget {
  const _StatCard({
    required this.icon,
    required this.value,
    required this.label,
    required this.color,
    required this.background,
  });

  final IconData icon;
  final String value;
  final String label;
  final Color color;
  final Color background;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(
        vertical: AppSpacing.sm,
        horizontal: AppSpacing.xxs,
      ),
      decoration: BoxDecoration(
        color: background.withValues(alpha: 0.8),
        borderRadius: BorderRadius.circular(AppRadius.md),
      ),
      child: Column(
        children: [
          Icon(icon, color: color, size: 30),
          const SizedBox(height: 4),
          Text(
            value,
            style: context.text.headlineSmall?.copyWith(
              fontWeight: FontWeight.w800,
            ),
          ),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              label,
              maxLines: 1,
              style: context.text.bodyMedium?.copyWith(
                color: context.palette.textSecondary,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _Section extends StatelessWidget {
  const _Section({
    required this.icon,
    required this.title,
    required this.children,
  });

  final IconData icon;
  final String title;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return _Panel(
      padding: const EdgeInsets.fromLTRB(
        AppSpacing.sm,
        AppSpacing.sm,
        AppSpacing.sm,
        AppSpacing.xxs,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              SizedBox(
                width: 34,
                child: Icon(icon, color: context.colors.primary, size: 28),
              ),
              const SizedBox(width: AppSpacing.sm),
              Expanded(
                child: Text(
                  title,
                  style: context.text.titleMedium?.copyWith(
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.xxs),
          for (var i = 0; i < children.length; i++) ...[
            if (i > 0)
              Divider(
                height: 1,
                indent: 34 + AppSpacing.sm,
                color: context.palette.border,
              ),
            children[i],
          ],
        ],
      ),
    );
  }
}

class _InfoRow extends StatelessWidget {
  const _InfoRow(this.icon, this.label, this.value);

  final IconData icon;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 13),
      child: Row(
        children: [
          SizedBox(
            width: 34,
            child: Icon(icon, size: 24, color: palette.textPrimary),
          ),
          const SizedBox(width: AppSpacing.sm),
          Text(
            label,
            style: context.text.bodyMedium?.copyWith(
              color: palette.textSecondary,
            ),
          ),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: Text(
              value,
              textAlign: TextAlign.end,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: context.text.bodyMedium?.copyWith(
                color: palette.textPrimary,
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _NavRow extends StatelessWidget {
  const _NavRow({
    required this.icon,
    required this.title,
    required this.onTap,
    this.value,
  });

  final IconData icon;
  final String title;
  final String? value;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(AppRadius.sm),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 12),
        child: Row(
          children: [
            SizedBox(
              width: 34,
              child: Icon(icon, size: 26, color: palette.textPrimary),
            ),
            const SizedBox(width: AppSpacing.sm),
            Expanded(
              child: Text(
                title,
                style: context.text.bodyLarge?.copyWith(
                  color: palette.textSecondary,
                ),
              ),
            ),
            if (value != null) ...[
              Text(
                value!,
                style: context.text.bodyLarge?.copyWith(
                  color: palette.textSecondary,
                ),
              ),
              const SizedBox(width: AppSpacing.xs),
            ],
            Icon(
              Icons.chevron_right_rounded,
              color: palette.textPrimary,
              size: 24,
            ),
          ],
        ),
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
      icon: const Icon(Icons.logout_rounded, size: 22),
      label: const Text('Log Out'),
      style: OutlinedButton.styleFrom(
        minimumSize: const Size.fromHeight(48),
        foregroundColor: error,
        backgroundColor: context.palette.errorSoft,
        side: BorderSide(color: error.withValues(alpha: 0.45)),
        textStyle: context.text.titleSmall?.copyWith(
          fontWeight: FontWeight.w600,
        ),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadius.md),
        ),
      ),
    );
  }
}

class _Panel extends StatelessWidget {
  const _Panel({required this.child, required this.padding});

  final Widget child;
  final EdgeInsets padding;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: padding,
      decoration: BoxDecoration(
        color: context.colors.surface,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: context.palette.border),
        boxShadow: [
          BoxShadow(
            color: context.palette.shadow,
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: child,
    );
  }
}
