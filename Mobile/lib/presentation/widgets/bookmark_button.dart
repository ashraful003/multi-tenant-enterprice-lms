import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/errors/error_handler.dart';
import '../../core/theme/app_palette.dart';
import '../../core/utils/snackbar_utils.dart';
import '../controllers/bookmark_controller.dart';

class BookmarkButton extends ConsumerWidget {
  const BookmarkButton({
    super.key,
    required this.courseId,
    this.filled = false,
    this.size = 22,
  });

  final String courseId;

  final bool filled;
  final double size;

  Future<void> _toggle(BuildContext context, WidgetRef ref) async {
    try {
      final saved = await ref
          .read(bookmarkControllerProvider.notifier)
          .toggle(courseId);
      if (context.mounted) {
        context.showSnack(
          saved ? 'Saved to bookmarks' : 'Removed from bookmarks',
          type: SnackType.success,
        );
      }
    } catch (e) {
      if (context.mounted) {
        context.showSnack(messageFromError(e), type: SnackType.error);
      }
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final saved = ref.watch(isBookmarkedProvider(courseId));
    final color = saved
        ? context.colors.primary
        : context.palette.textSecondary;
    final icon = Icon(
      saved ? Icons.bookmark_rounded : Icons.bookmark_border_rounded,
      color: color,
      size: size,
    );
    final button = IconButton(
      tooltip: saved ? 'Remove bookmark' : 'Bookmark',
      visualDensity: VisualDensity.compact,
      onPressed: () => _toggle(context, ref),
      icon: AnimatedSwitcher(
        duration: const Duration(milliseconds: 200),
        transitionBuilder: (c, a) => ScaleTransition(scale: a, child: c),
        child: KeyedSubtree(key: ValueKey(saved), child: icon),
      ),
    );
    if (!filled) return button;
    return DecoratedBox(
      decoration: BoxDecoration(
        color: context.colors.surface.withValues(alpha: 0.95),
        shape: BoxShape.circle,
      ),
      child: button,
    );
  }
}
