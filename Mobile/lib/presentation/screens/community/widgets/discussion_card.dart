import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/errors/error_handler.dart';
import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/theme/app_palette.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/utils/snackbar_utils.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/proshikhon_logo.dart';
import '../../../../domain/entities/discussion_post.dart';
import '../../../controllers/auth_controller.dart';
import '../../../controllers/community_controller.dart';
import '../../../widgets/user_avatar.dart';

enum _PostMenu { view, like, copy, report }

class DiscussionCard extends ConsumerWidget {
  const DiscussionCard({super.key, required this.post});

  final DiscussionPost post;

  static const _avatars = {
    'community_rahim': 'assets/images/avatar_rahim_ahmed.png',
    'community_sadia': 'assets/images/avatar_sadia_khan.png',
    'community_tanvir': 'assets/images/avatar_tanvir_hasan.png',
  };

  Future<void> _like(BuildContext context, WidgetRef ref) async {
    try {
      await ref.read(communityControllerProvider.notifier).toggleLike(post.id);
    } catch (e) {
      if (context.mounted) {
        context.showSnack(messageFromError(e), type: SnackType.error);
      }
    }
  }

  void _onMenu(BuildContext context, WidgetRef ref, _PostMenu action) {
    switch (action) {
      case _PostMenu.view:
        _showDetails(context);
      case _PostMenu.like:
        _like(context, ref);
      case _PostMenu.copy:
        Clipboard.setData(ClipboardData(text: '${post.title}\n\n${post.body}'));
        context.showSnack('Discussion copied', type: SnackType.success);
      case _PostMenu.report:
        context.showSnack(
          'Thanks for letting us know. Our team will review this post.',
        );
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final palette = context.palette;
    final primary = context.colors.primary;
    final userId = ref.watch(currentUserIdProvider) ?? '';
    final liked = post.isLikedBy(userId);

    return Material(
      color: context.colors.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppRadius.lg),
        side: BorderSide(color: palette.border),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => _showDetails(context),
        child: Padding(
          padding: const EdgeInsets.fromLTRB(
            AppSpacing.md,
            AppSpacing.sm,
            AppSpacing.xs,
            AppSpacing.sm,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  post.isAnnouncement
                      ? const LogoMark(size: 40)
                      : UserAvatar(
                          name: post.authorName,
                          colorIndex: post.avatarColorIndex,
                          size: 40,
                          imageAsset: _avatars[post.authorId],
                        ),
                  const SizedBox(width: AppSpacing.sm),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          post.authorName,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: context.text.titleSmall?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        Text(
                          Formatters.relative(post.createdAt),
                          style: context.text.bodySmall?.copyWith(
                            fontSize: 11.5,
                          ),
                        ),
                      ],
                    ),
                  ),
                  _StatusBadge(post: post),
                  SizedBox(
                    width: 36,
                    height: 36,
                    child: PopupMenuButton<_PostMenu>(
                      tooltip: 'More',
                      padding: EdgeInsets.zero,
                      icon: Icon(
                        Icons.more_horiz_rounded,
                        color: palette.textSecondary,
                      ),
                      onSelected: (a) => _onMenu(context, ref, a),
                      itemBuilder: (_) => [
                        const PopupMenuItem(
                          value: _PostMenu.view,
                          child: Text('View Discussion'),
                        ),
                        PopupMenuItem(
                          value: _PostMenu.like,
                          child: Text(liked ? 'Unlike' : 'Like'),
                        ),
                        const PopupMenuItem(
                          value: _PostMenu.copy,
                          child: Text('Copy Text'),
                        ),
                        const PopupMenuItem(
                          value: _PostMenu.report,
                          child: Text('Report Post'),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              Padding(
                padding: const EdgeInsets.only(right: AppSpacing.sm),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const SizedBox(height: AppSpacing.xs),
                    Text(
                      post.title,
                      style: context.text.titleSmall?.copyWith(
                        fontSize: 14.5,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    if (post.body.isNotEmpty) ...[
                      const SizedBox(height: 2),
                      Text(
                        post.body,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: context.text.bodySmall?.copyWith(
                          fontSize: 12,
                          height: 1.4,
                        ),
                      ),
                    ],
                    const SizedBox(height: AppSpacing.sm),
                    Row(
                      children: [
                        Expanded(
                          child: Wrap(
                            spacing: 6,
                            runSpacing: 6,
                            children: [
                              for (var i = 0; i < post.tags.length; i++)
                                _Tag(label: post.tags[i], first: i == 0),
                            ],
                          ),
                        ),
                        const SizedBox(width: AppSpacing.xs),
                        Icon(
                          Icons.chat_bubble_outline_rounded,
                          size: 17,
                          color: palette.textSecondary,
                        ),
                        const SizedBox(width: 4),
                        Text(
                          '${post.replyCount} '
                          '${post.replyCount == 1 ? 'reply' : 'replies'}',
                          style: context.text.labelMedium?.copyWith(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                        const SizedBox(width: AppSpacing.xs),
                        InkWell(
                          borderRadius: BorderRadius.circular(AppRadius.sm),
                          onTap: () => _like(context, ref),
                          child: Padding(
                            padding: const EdgeInsets.all(4),
                            child: Row(
                              children: [
                                Icon(
                                  liked
                                      ? Icons.thumb_up_alt_rounded
                                      : Icons.thumb_up_alt_outlined,
                                  size: 17,
                                  color: liked
                                      ? primary
                                      : palette.textSecondary,
                                ),
                                const SizedBox(width: 4),
                                Text(
                                  '${post.likeCount}',
                                  style: context.text.labelMedium?.copyWith(
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w500,
                                    color: liked ? primary : null,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _showDetails(BuildContext context) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (sheet) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(
            AppSpacing.page,
            0,
            AppSpacing.page,
            AppSpacing.lg,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(post.title, style: sheet.text.titleLarge),
              const SizedBox(height: AppSpacing.xs),
              Text(
                '${post.authorName} · ${Formatters.relative(post.createdAt)}',
                style: sheet.text.bodySmall,
              ),
              const SizedBox(height: AppSpacing.md),
              Text(post.body, style: sheet.text.bodyLarge),
              const SizedBox(height: AppSpacing.md),
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: [
                  for (var i = 0; i < post.tags.length; i++)
                    _Tag(label: post.tags[i], first: i == 0),
                ],
              ),
              const SizedBox(height: AppSpacing.lg),
              TipBanner(
                title: '${post.replyCount} replies',
                message:
                    'Replying to discussions will be available when '
                    'Proshikhon connects to its community servers.',
                icon: Icons.forum_outlined,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _StatusBadge extends StatelessWidget {
  const _StatusBadge({required this.post});
  final DiscussionPost post;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final (String label, IconData icon, Color fg, Color bg)? badge =
        post.isAnnouncement
        ? (
            'Announcement',
            Icons.campaign_rounded,
            palette.orange,
            palette.orangeSoft,
          )
        : post.isAnswered
        ? (
            'Answered',
            Icons.check_circle_rounded,
            palette.success,
            palette.successSoft,
          )
        : post.isTrending
        ? (
            'Trending',
            Icons.local_fire_department_rounded,
            palette.purple,
            palette.purpleSoft,
          )
        : post.isNew(DateTime.now())
        ? (
            'New',
            Icons.pending_rounded,
            context.colors.primary,
            palette.primarySoft,
          )
        : null;
    if (badge == null) return const SizedBox.shrink();
    return Container(
      padding: const EdgeInsets.fromLTRB(6, 3, 10, 3),
      decoration: BoxDecoration(
        color: badge.$4,
        borderRadius: BorderRadius.circular(AppRadius.sm),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(badge.$2, size: 15, color: badge.$3),
          const SizedBox(width: 4),
          Text(
            badge.$1,
            style: context.text.labelSmall?.copyWith(
              color: badge.$3,
              fontSize: 11,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }
}

class _Tag extends StatelessWidget {
  const _Tag({required this.label, required this.first});
  final String label;
  final bool first;

  static const _general = 'General Discussion';

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final (Color fg, Color bg) = label == _general
        ? (palette.purple, palette.purpleSoft)
        : first
        ? (palette.error, palette.errorSoft)
        : (context.colors.primary, palette.primarySoft);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(AppRadius.sm),
      ),
      child: Text(
        label,
        style: context.text.labelSmall?.copyWith(color: fg, fontSize: 11),
      ),
    );
  }
}
