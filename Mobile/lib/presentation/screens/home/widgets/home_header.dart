import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/routes/app_routes.dart';
import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/theme/app_palette.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/utils/responsive.dart';
import '../../../../core/widgets/proshikhon_logo.dart';
import '../../../../domain/entities/user.dart';
import '../../../controllers/auth_controller.dart';
import '../../../controllers/notifications_controller.dart';
import '../../../widgets/user_avatar.dart';

class HomeHeader extends ConsumerWidget {
  const HomeHeader({super.key, this.showSearch = false});

  final bool showSearch;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(currentUserProvider);
    final hasUnread = ref.watch(unreadNotificationCountProvider) > 0;
    final small = context.responsive.isSmallPhone;

    return Row(
      children: [
        Expanded(
          child: Align(
            alignment: Alignment.centerLeft,
            child: FittedBox(
              fit: BoxFit.scaleDown,
              child: ProshikhonLogo(markSize: small ? 32 : 38),
            ),
          ),
        ),
        if (showSearch)
          IconButton(
            tooltip: 'Search courses',
            visualDensity: VisualDensity.compact,
            onPressed: () => context.push(AppRoutes.courses),
            icon: const Icon(Icons.search_rounded, size: 27),
          ),
        IconButton(
          tooltip: 'Notifications',
          visualDensity: showSearch ? VisualDensity.compact : null,
          onPressed: () => context.push(AppRoutes.notifications),
          icon: Badge(
            isLabelVisible: hasUnread,
            smallSize: 9,
            backgroundColor: context.palette.error,
            child: const Icon(Icons.notifications_none_rounded, size: 27),
          ),
        ),
        if (user != null) _AccountChip(user: user, compact: small),
      ],
    );
  }
}

enum _MenuAction { profile, certificates }

class _AccountChip extends ConsumerWidget {
  const _AccountChip({required this.user, required this.compact});

  final AppUser user;
  final bool compact;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return PopupMenuButton<_MenuAction>(
      tooltip: 'Account',
      position: PopupMenuPosition.under,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppRadius.md),
      ),
      onSelected: (action) {
        switch (action) {
          case _MenuAction.profile:
            context.push(AppRoutes.profile);
          case _MenuAction.certificates:
            context.push(AppRoutes.certificates);
        }
      },
      itemBuilder: (_) => const [
        PopupMenuItem(value: _MenuAction.profile, child: Text('My Profile')),
        PopupMenuItem(
          value: _MenuAction.certificates,
          child: Text('My Certificates'),
        ),
      ],
      child: Padding(
        padding: const EdgeInsets.only(left: AppSpacing.xxs),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            UserAvatar(
              name: user.fullName,
              colorIndex: user.avatarColorIndex,
              photo: user.photo,
              size: compact ? 36 : 40,
            ),
            if (!compact) ...[
              const SizedBox(width: AppSpacing.xs),
              ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 84),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      'Hi, ${Formatters.firstName(user.fullName)}',
                      style: context.text.titleSmall,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    Text(user.role.label, style: context.text.bodySmall),
                  ],
                ),
              ),
            ],
            Icon(
              Icons.keyboard_arrow_down_rounded,
              color: context.palette.textPrimary,
            ),
          ],
        ),
      ),
    );
  }
}
