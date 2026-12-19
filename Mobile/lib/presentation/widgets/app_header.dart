import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/routes/app_routes.dart';
import '../../core/theme/app_dimensions.dart';
import '../../core/theme/app_palette.dart';
import '../../core/utils/responsive.dart';
import '../../core/widgets/proshikhon_logo.dart';
import '../controllers/auth_controller.dart';
import '../controllers/notifications_controller.dart';
import 'user_avatar.dart';

extension BackNavigation on BuildContext {
  void goBack([String fallback = AppRoutes.home]) =>
      canPop() ? pop() : go(fallback);
}

class BrandHeader extends ConsumerWidget {
  const BrandHeader({super.key, this.showSearch = false});

  final bool showSearch;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(currentUserProvider);
    final small = context.responsive.isSmallPhone;
    return Padding(
      padding: const EdgeInsets.only(top: AppSpacing.xs, bottom: AppSpacing.sm),
      child: Row(
        children: [
          Expanded(
            child: Align(
              alignment: Alignment.centerLeft,
              child: ProshikhonLogo(markSize: small ? 32 : 38),
            ),
          ),
          if (showSearch)
            IconButton(
              tooltip: 'Search courses',
              onPressed: () => context.push(AppRoutes.courses),
              icon: const Icon(Icons.search_rounded),
            ),
          const NotificationBell(),
          const SizedBox(width: AppSpacing.xxs),
          if (user != null)
            InkWell(
              customBorder: const CircleBorder(),
              onTap: () => context.push(AppRoutes.profile),
              child: UserAvatar(
                name: user.fullName,
                colorIndex: user.avatarColorIndex,
                photo: user.photo,
                size: small ? 36 : 42,
              ),
            ),
        ],
      ),
    );
  }
}

class NotificationBell extends ConsumerWidget {
  const NotificationBell({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final unread = ref.watch(unreadNotificationCountProvider);
    return IconButton(
      tooltip: 'Notifications',
      onPressed: () => context.push(AppRoutes.notifications),
      icon: Badge(
        isLabelVisible: unread > 0,
        label: Text(unread > 9 ? '9+' : '$unread'),
        backgroundColor: context.palette.error,
        child: const Icon(Icons.notifications_none_rounded),
      ),
    );
  }
}

class PageTitle extends StatelessWidget {
  const PageTitle({
    super.key,
    required this.title,
    this.subtitle,
    this.trailing,
    this.showBack = false,
    this.backFallback = AppRoutes.home,
  });

  final String title;
  final String? subtitle;
  final Widget? trailing;

  final bool showBack;
  final String backFallback;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: AppSpacing.md),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          if (showBack) ...[
            Padding(
              padding: const EdgeInsets.only(bottom: 2),
              child: IconButton(
                tooltip: 'Back',
                onPressed: () => context.goBack(backFallback),
                padding: EdgeInsets.zero,
                constraints: const BoxConstraints.tightFor(
                  width: 36,
                  height: 40,
                ),
                icon: Icon(
                  Icons.arrow_back_rounded,
                  color: context.colors.primary,
                  size: 28,
                ),
              ),
            ),
            const SizedBox(width: AppSpacing.xxs),
          ],
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: context.text.headlineMedium),
                if (subtitle != null) ...[
                  const SizedBox(height: 4),
                  Text(subtitle!, style: context.text.bodyLarge),
                ],
              ],
            ),
          ),
          ?trailing,
        ],
      ),
    );
  }
}

class SimpleAppBar extends StatelessWidget implements PreferredSizeWidget {
  const SimpleAppBar({
    super.key,
    this.title,
    this.actions,
    this.backFallback = AppRoutes.home,
  });

  final String? title;
  final List<Widget>? actions;

  final String backFallback;

  @override
  Size get preferredSize => const Size.fromHeight(kToolbarHeight);

  @override
  Widget build(BuildContext context) {
    return AppBar(
      title: title == null ? null : Text(title!),
      leading: IconButton(
        tooltip: 'Back',
        icon: const Icon(Icons.arrow_back_ios_new_rounded, size: 20),
        onPressed: () => context.goBack(backFallback),
      ),
      actions: actions,
    );
  }
}
