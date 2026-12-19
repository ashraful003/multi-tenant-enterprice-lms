import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/errors/error_handler.dart';
import '../../core/routes/app_routes.dart';
import '../../core/theme/app_palette.dart';
import '../../core/utils/snackbar_utils.dart';
import '../../core/widgets/progress_widgets.dart';
import '../../domain/entities/course.dart';
import '../../domain/entities/offline_download.dart';
import '../controllers/auth_controller.dart';
import '../controllers/offline_controller.dart';

Future<void> startOfflineDownload(
  BuildContext context,
  WidgetRef ref,
  Course course,
) async {
  try {
    final d = await ref
        .read(offlineControllerProvider.notifier)
        .download(course);
    if (!context.mounted) return;
    context.showSnack(
      d.isComplete
          ? '“${course.title}” is already available offline.'
          : 'Downloading “${course.title}”. Track it in Offline Learning.',
      type: SnackType.success,
    );
  } catch (e) {
    if (context.mounted) {
      context.showSnack(messageFromError(e), type: SnackType.error);
    }
  }
}

final offlineDownloadForProvider = Provider.family<OfflineDownload?, String>((
  ref,
  courseId,
) {
  final userId = ref.watch(currentUserIdProvider);
  if (userId == null) return null;
  final id = OfflineDownload.idFor(userId, courseId);
  final list = ref.watch(offlineControllerProvider).value ?? const [];
  return list.where((d) => d.id == id).firstOrNull;
});

class OfflineDownloadButton extends ConsumerWidget {
  const OfflineDownloadButton({super.key, required this.course});

  final Course course;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final palette = context.palette;
    final primary = context.colors.primary;
    final d = ref.watch(offlineDownloadForProvider(course.id));

    if (d == null) {
      return IconButton(
        tooltip: 'Download for offline',
        onPressed: () => startOfflineDownload(context, ref, course),
        icon: const Icon(Icons.download_rounded),
      );
    }
    if (d.isComplete) {
      return IconButton(
        tooltip: 'Available offline',
        onPressed: () => context.push(AppRoutes.offline),
        icon: Icon(Icons.download_done_rounded, color: palette.success),
      );
    }
    return IconButton(
      tooltip: d.paused ? 'Download paused' : 'Downloading ${d.percent}%',
      onPressed: () => d.paused
          ? startOfflineDownload(context, ref, course)
          : context.push(AppRoutes.offline),
      icon: ProgressRing(
        value: d.progress,
        size: 26,
        strokeWidth: 3,
        color: d.paused ? palette.textMuted : primary,
        child: Icon(
          d.paused ? Icons.play_arrow_rounded : Icons.arrow_downward_rounded,
          size: 14,
          color: d.paused ? palette.textMuted : primary,
        ),
      ),
    );
  }
}
