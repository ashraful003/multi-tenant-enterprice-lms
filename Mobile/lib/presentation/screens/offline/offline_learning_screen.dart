import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/errors/error_handler.dart';
import '../../../core/routes/app_routes.dart';
import '../../../core/theme/app_dimensions.dart';
import '../../../core/theme/app_palette.dart';
import '../../../core/utils/formatters.dart';
import '../../../core/utils/snackbar_utils.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/progress_widgets.dart';
import '../../../core/widgets/state_views.dart';
import '../../../domain/entities/course.dart';
import '../../../domain/entities/learning_summary.dart';
import '../../../domain/entities/lesson.dart';
import '../../../domain/entities/offline_download.dart';
import '../../../domain/usecases/offline_usecases.dart';
import '../../controllers/offline_controller.dart';
import '../../providers/course_providers.dart';
import '../../providers/learning_providers.dart';
import '../../widgets/app_header.dart';
import '../../widgets/course_visuals.dart';
import '../../widgets/handwritten.dart';
import '../../widgets/offline_download_button.dart';
import '../home/widgets/home_header.dart';

enum _Tab { all, downloading, completed }

enum _Sort { recentlyOpened, name, size }

extension on _Sort {
  String get label => switch (this) {
    _Sort.recentlyOpened => 'Recently Opened',
    _Sort.name => 'Name',
    _Sort.size => 'Size',
  };
}

class OfflineLearningScreen extends ConsumerStatefulWidget {
  const OfflineLearningScreen({super.key});

  @override
  ConsumerState<OfflineLearningScreen> createState() =>
      _OfflineLearningScreenState();
}

class _OfflineLearningScreenState extends ConsumerState<OfflineLearningScreen> {
  _Tab _tab = _Tab.all;
  _Sort _sort = _Sort.recentlyOpened;
  String _query = '';

  Future<void> _run(Future<void> Function() action) async {
    try {
      await action();
    } catch (e) {
      if (mounted) {
        context.showSnack(messageFromError(e), type: SnackType.error);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final downloads = ref.watch(offlineControllerProvider);
    final courses = {
      for (final c in ref.watch(coursesProvider).value ?? const <Course>[])
        c.id: c,
    };

    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: AsyncValueView(
          value: downloads,
          onRetry: () => ref.invalidate(offlineControllerProvider),
          data: (all) {
            final q = _query.trim().toLowerCase();
            bool matches(OfflineDownload d) =>
                q.isEmpty ||
                (courses[d.courseId]?.title.toLowerCase().contains(q) ?? false);
            final active = all
                .where((d) => d.isActive && courses.containsKey(d.courseId))
                .toList();
            final done = all
                .where((d) => d.isComplete && courses.containsKey(d.courseId))
                .toList();
            _sortDone(done, courses);
            final shownActive = active.where(matches).toList();
            final shownDone = done.where(matches).toList();

            return ListView(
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
                        showBack: true,
                        title: 'Offline Learning',
                        subtitle:
                            'Download lessons and access them anytime, even '
                            'without internet.',
                      ),
                      _Tabs(
                        selected: _tab,
                        downloading: active.length,
                        completed: done.length,
                        onChanged: (t) => setState(() => _tab = t),
                      ),
                      const SizedBox(height: AppSpacing.sm),
                      TextField(
                        onChanged: (v) => setState(() => _query = v),
                        textInputAction: TextInputAction.search,
                        decoration: const InputDecoration(
                          hintText: 'Search downloaded content...',
                          prefixIcon: Icon(Icons.search_rounded),
                          isDense: true,
                        ),
                      ),
                      const SizedBox(height: AppSpacing.md),
                      _StorageCard(
                        onManage: () => _manageStorage(all, courses),
                      ),
                      if (_tab != _Tab.completed) ...[
                        const SizedBox(height: AppSpacing.lg),
                        _SectionHeader(
                          title: 'Active Downloads (${active.length})',
                          trailing: active.isEmpty
                              ? null
                              : _HeaderAction(
                                  icon: active.any((d) => !d.paused)
                                      ? Icons.pause_rounded
                                      : Icons.play_arrow_rounded,
                                  label: active.any((d) => !d.paused)
                                      ? 'Pause All'
                                      : 'Resume All',
                                  onTap: () => _run(
                                    ref
                                        .read(
                                          offlineControllerProvider.notifier,
                                        )
                                        .toggleAll,
                                  ),
                                ),
                        ),
                        const SizedBox(height: AppSpacing.sm),
                        if (shownActive.isEmpty)
                          _EmptyNote(
                            text: q.isNotEmpty
                                ? 'No active downloads match your search.'
                                : 'Nothing downloading. Tap “Download More '
                                      'Courses” below, or the download icon '
                                      'on any course or lesson.',
                          )
                        else
                          for (final d in shownActive) ...[
                            _ActiveTile(
                              download: d,
                              course: courses[d.courseId]!,
                              onToggle: () => _run(
                                () => ref
                                    .read(offlineControllerProvider.notifier)
                                    .setPaused(d.id, !d.paused),
                              ),
                              onCancel: () => _confirmRemove(
                                d,
                                courses[d.courseId]!,
                                cancel: true,
                              ),
                            ),
                            const SizedBox(height: AppSpacing.xs),
                          ],
                      ],
                      if (_tab != _Tab.downloading) ...[
                        const SizedBox(height: AppSpacing.lg),
                        _SectionHeader(
                          title: 'Downloaded Courses (${done.length})',
                          trailing: _HeaderAction(
                            icon: Icons.swap_vert_rounded,
                            label: _sort.label,
                            iconAfter: true,
                            muted: true,
                            onTap: () => setState(
                              () => _sort =
                                  _Sort.values[(_sort.index + 1) %
                                      _Sort.values.length],
                            ),
                          ),
                        ),
                        const SizedBox(height: AppSpacing.sm),
                        if (shownDone.isEmpty)
                          _EmptyNote(
                            text: q.isNotEmpty
                                ? 'No downloaded courses match your search.'
                                : 'Downloaded courses will appear here.',
                          )
                        else
                          for (final d in shownDone) ...[
                            _DownloadedTile(
                              download: d,
                              course: courses[d.courseId]!,
                              onOpen: () {
                                _run(
                                  () => ref
                                      .read(offlineControllerProvider.notifier)
                                      .markOpened(d.id),
                                );
                                context.push(AppRoutes.course(d.courseId));
                              },
                              onRemove: () =>
                                  _confirmRemove(d, courses[d.courseId]!),
                            ),
                            const SizedBox(height: AppSpacing.xs),
                          ],
                      ],
                      const SizedBox(height: AppSpacing.sm),
                      _AddDownloadsTile(
                        onTap: () => showModalBottomSheet<void>(
                          context: context,
                          showDragHandle: true,
                          isScrollControlled: true,
                          builder: (_) => const _AddDownloadsSheet(),
                        ),
                      ),
                      const SizedBox(height: AppSpacing.md),
                      const _AccessBanner(),
                    ],
                  ),
                ),
              ],
            );
          },
        ),
      ),
    );
  }

  void _sortDone(List<OfflineDownload> done, Map<String, Course> courses) {
    switch (_sort) {
      case _Sort.recentlyOpened:
        done.sort((a, b) {
          final at = a.lastOpenedAt ?? a.completedAt ?? a.startedAt;
          final bt = b.lastOpenedAt ?? b.completedAt ?? b.startedAt;
          return bt.compareTo(at);
        });
      case _Sort.name:
        done.sort(
          (a, b) => (courses[a.courseId]?.title ?? '').compareTo(
            courses[b.courseId]?.title ?? '',
          ),
        );
      case _Sort.size:
        done.sort((a, b) => b.sizeMb.compareTo(a.sizeMb));
    }
  }

  Future<void> _confirmRemove(
    OfflineDownload d,
    Course course, {
    bool cancel = false,
  }) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (dialog) => AlertDialog(
        title: Text(cancel ? 'Cancel download?' : 'Remove download?'),
        content: Text(
          cancel
              ? '“${course.title}” will stop downloading.'
              : '“${course.title}” will no longer be available offline. '
                    'Your progress is kept.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialog, false),
            child: const Text('Keep'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialog, true),
            child: Text(cancel ? 'Cancel Download' : 'Remove'),
          ),
        ],
      ),
    );
    if (ok != true) return;
    await _run(() => ref.read(offlineControllerProvider.notifier).remove(d.id));
    if (mounted) {
      context.showSnack(
        cancel ? 'Download cancelled' : 'Download removed',
        type: SnackType.success,
      );
    }
  }

  void _manageStorage(List<OfflineDownload> all, Map<String, Course> courses) {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (_) => _ManageStorageSheet(courses: courses),
    );
  }
}

class _Tabs extends StatelessWidget {
  const _Tabs({
    required this.selected,
    required this.downloading,
    required this.completed,
    required this.onChanged,
  });

  final _Tab selected;
  final int downloading;
  final int completed;
  final ValueChanged<_Tab> onChanged;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final primary = context.colors.primary;
    final labels = {
      _Tab.all: 'All',
      _Tab.downloading: 'Downloading ($downloading)',
      _Tab.completed: 'Completed ($completed)',
    };
    return Row(
      children: [
        for (final e in labels.entries) ...[
          if (e.key != _Tab.all) const SizedBox(width: AppSpacing.xs),
          Expanded(
            flex: e.key == _Tab.all ? 4 : 5,
            child: Material(
              color: e.key == selected ? primary : palette.surfaceAlt,
              borderRadius: BorderRadius.circular(AppRadius.sm),
              child: InkWell(
                borderRadius: BorderRadius.circular(AppRadius.sm),
                onTap: () => onChanged(e.key),
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 11),
                  child: Center(
                    child: FittedBox(
                      fit: BoxFit.scaleDown,
                      child: Text(
                        e.value,
                        style: context.text.labelMedium?.copyWith(
                          fontSize: 13,
                          fontWeight: e.key == selected
                              ? FontWeight.w600
                              : FontWeight.w500,
                          color: e.key == selected
                              ? Colors.white
                              : palette.textPrimary,
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ],
    );
  }
}

class _StorageCard extends ConsumerWidget {
  const _StorageCard({required this.onManage});

  final VoidCallback onManage;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final palette = context.palette;
    final primary = context.colors.primary;
    final usedMb = ref.watch(offlineUsedMbProvider);
    final fraction = (usedMb / offlineQuotaMb).clamp(0.0, 1.0);
    return _Panel(
      child: Row(
        children: [
          Container(
            width: 56,
            height: 56,
            decoration: BoxDecoration(
              color: primary.withValues(alpha: 0.12),
              shape: BoxShape.circle,
            ),
            child: Icon(Icons.storage_rounded, color: primary, size: 30),
          ),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Device Storage',
                  style: context.text.bodySmall?.copyWith(
                    color: palette.textPrimary,
                  ),
                ),
                FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerLeft,
                  child: Text.rich(
                    TextSpan(
                      children: [
                        TextSpan(
                          text: _gb(usedMb),
                          style: const TextStyle(
                            fontSize: 20,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        TextSpan(
                          text: ' used of ${_gb(offlineQuotaMb)}',
                          style: TextStyle(
                            fontSize: 13,
                            color: palette.textSecondary,
                          ),
                        ),
                      ],
                    ),
                    style: TextStyle(color: palette.textPrimary),
                  ),
                ),
                const SizedBox(height: 6),
                Row(
                  children: [
                    Expanded(child: AppProgressBar(value: fraction, height: 7)),
                    const SizedBox(width: AppSpacing.xs),
                    Text(
                      '${(fraction * 100).round()}% used',
                      style: context.text.labelSmall,
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(width: AppSpacing.sm),
          OutlinedButton.icon(
            onPressed: onManage,
            icon: const Icon(Icons.settings_outlined, size: 18),
            label: Text(
              _roomy(context) ? 'Manage Storage' : 'Manage\nStorage',
              textAlign: TextAlign.center,
            ),
            style: OutlinedButton.styleFrom(
              minimumSize: const Size(0, 44),
              padding: const EdgeInsets.symmetric(horizontal: 10),
              textStyle: context.text.labelMedium?.copyWith(
                fontWeight: FontWeight.w600,
                height: 1.2,
              ),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(AppRadius.sm),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

bool _roomy(BuildContext context) => MediaQuery.sizeOf(context).width >= 400;

String _gb(int mb) {
  final gb = mb / 1024;
  if (gb >= 1) {
    final text = gb.toStringAsFixed(gb >= 10 || gb % 1 == 0 ? 0 : 1);
    return '$text GB';
  }
  return '$mb MB';
}

class _SectionHeader extends StatelessWidget {
  const _SectionHeader({required this.title, this.trailing});

  final String title;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(
          child: Text(
            title,
            style: context.text.titleMedium?.copyWith(
              fontSize: 17,
              fontWeight: FontWeight.w800,
            ),
          ),
        ),
        ?trailing,
      ],
    );
  }
}

class _HeaderAction extends StatelessWidget {
  const _HeaderAction({
    required this.icon,
    required this.label,
    required this.onTap,
    this.iconAfter = false,
    this.muted = false,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;
  final bool iconAfter;
  final bool muted;

  @override
  Widget build(BuildContext context) {
    final color = muted ? context.palette.textPrimary : context.colors.primary;
    final iconWidget = Icon(icon, size: 18, color: color);
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(AppRadius.sm),
      child: Padding(
        padding: const EdgeInsets.all(4),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (!iconAfter) ...[iconWidget, const SizedBox(width: 4)],
            Text(
              label,
              style: context.text.labelMedium?.copyWith(
                color: color,
                fontWeight: muted ? FontWeight.w500 : FontWeight.w600,
              ),
            ),
            if (iconAfter) ...[const SizedBox(width: 4), iconWidget],
          ],
        ),
      ),
    );
  }
}

class _ActiveTile extends ConsumerWidget {
  const _ActiveTile({
    required this.download,
    required this.course,
    required this.onToggle,
    required this.onCancel,
  });

  final OfflineDownload download;
  final Course course;
  final VoidCallback onToggle;
  final VoidCallback onCancel;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final palette = context.palette;
    final primary = context.colors.primary;
    final d = download;
    final lessons = ref.watch(courseLessonsProvider(course.id)).value;
    final (module, moduleLessons) = _currentModule(lessons, d.progress);

    final color = d.paused ? palette.textMuted : primary;

    return _Panel(
      padding: const EdgeInsets.fromLTRB(
        AppSpacing.sm,
        AppSpacing.sm,
        0,
        AppSpacing.sm,
      ),
      child: LayoutBuilder(
        builder: (context, c) {
          final s = (c.maxWidth / 400).clamp(0.78, 1.0);
          return Row(
            children: [
              _Thumb(course: course, width: 78 * s, height: 62 * s),
              SizedBox(width: AppSpacing.sm * s),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      course.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: context.text.titleSmall?.copyWith(
                        fontSize: 15 * s,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      module == null
                          ? Formatters.plural(course.lessonCount, 'Lesson')
                          : 'Module $module  ·  '
                                '${Formatters.plural(moduleLessons, 'Lesson')}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: context.text.bodySmall?.copyWith(fontSize: 12 * s),
                    ),
                    const SizedBox(height: 2),
                    Row(
                      children: [
                        Icon(
                          Icons.description_outlined,
                          size: 14 * s,
                          color: palette.textSecondary,
                        ),
                        SizedBox(width: 4 * s),
                        Flexible(
                          child: Text(
                            '${d.sizeMb} MB  ·  '
                            '${d.paused ? 'Paused' : '${OfflineLimits.minutesLeft(d)} min remaining'}',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: context.text.bodySmall?.copyWith(
                              fontSize: 12 * s,
                              color: d.paused ? palette.orange : null,
                            ),
                          ),
                        ),
                      ],
                    ),
                    SizedBox(height: 7 * s),
                    AppProgressBar(
                      value: d.progress,
                      height: 7 * s,
                      color: color,
                    ),
                  ],
                ),
              ),
              SizedBox(width: AppSpacing.md * s),
              ProgressRing(
                value: d.progress,
                size: 54 * s,
                strokeWidth: 6 * s,
                color: color,
                child: Text(
                  '${d.percent}%',
                  style: context.text.labelMedium?.copyWith(
                    fontSize: 13 * s,
                    fontWeight: FontWeight.w800,
                    color: palette.textPrimary,
                  ),
                ),
              ),
              SizedBox(width: AppSpacing.sm * s),
              Material(
                color: palette.primarySoft,
                shape: const CircleBorder(),
                child: InkWell(
                  customBorder: const CircleBorder(),
                  onTap: onToggle,
                  child: SizedBox.square(
                    dimension: 40 * s,
                    child: Icon(
                      d.paused ? Icons.play_arrow_rounded : Icons.pause_rounded,
                      color: primary,
                      size: 22 * s,
                    ),
                  ),
                ),
              ),
              SizedBox(
                width: 34 * s,
                child: _TileMenu(
                  items: [
                    (
                      'Course Details',
                      () => context.push(AppRoutes.course(course.id)),
                    ),
                    ('Cancel Download', onCancel),
                  ],
                ),
              ),
            ],
          );
        },
      ),
    );
  }

  static (int?, int) _currentModule(List<Lesson>? lessons, double progress) {
    if (lessons == null || lessons.isEmpty) return (null, 0);
    final sections = <String>[];
    for (final l in lessons) {
      if (!sections.contains(l.section)) sections.add(l.section);
    }
    final i = (progress * sections.length).floor().clamp(
      0,
      sections.length - 1,
    );
    final count = lessons.where((l) => l.section == sections[i]).length;
    return (i + 1, count);
  }
}

class _DownloadedTile extends StatelessWidget {
  const _DownloadedTile({
    required this.download,
    required this.course,
    required this.onOpen,
    required this.onRemove,
  });

  final OfflineDownload download;
  final Course course;
  final VoidCallback onOpen;
  final VoidCallback onRemove;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final opened = download.lastOpenedAt;

    return _Panel(
      padding: const EdgeInsets.fromLTRB(
        AppSpacing.sm,
        AppSpacing.sm,
        0,
        AppSpacing.sm,
      ),
      child: LayoutBuilder(
        builder: (context, c) {
          final s = (c.maxWidth / 400).clamp(0.78, 1.0);
          return Row(
            children: [
              _Thumb(course: course, width: 78 * s, height: 62 * s),
              SizedBox(width: AppSpacing.sm * s),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      course.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: context.text.titleSmall?.copyWith(
                        fontSize: 15 * s,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '${Formatters.plural(course.lessonCount, 'Lesson')}  ·  '
                      '${download.sizeMb} MB',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: context.text.bodySmall?.copyWith(fontSize: 12 * s),
                    ),
                    SizedBox(height: 6 * s),
                    Wrap(
                      spacing: 8 * s,
                      runSpacing: 3,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        FittedBox(
                          fit: BoxFit.scaleDown,
                          child: _DownloadedBadge(scale: s),
                        ),
                        Text(
                          opened == null
                              ? 'Not opened yet'
                              : 'Last opened ${Formatters.relative(opened)}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: context.text.labelSmall?.copyWith(
                            fontSize: 10.5 * s,
                            color: palette.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              SizedBox(width: AppSpacing.xs * s),
              FilledButton.icon(
                onPressed: onOpen,
                icon: Icon(Icons.play_circle_fill_rounded, size: 20 * s),
                label: const Text('Open Offline', maxLines: 1),
                style: FilledButton.styleFrom(
                  minimumSize: Size(0, 40 * s),
                  padding: EdgeInsets.symmetric(horizontal: 12 * s),
                  textStyle: context.text.labelMedium?.copyWith(
                    fontSize: 13 * s,
                    fontWeight: FontWeight.w600,
                  ),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(AppRadius.sm + 2),
                  ),
                ),
              ),
              SizedBox(
                width: 34 * s,
                child: _TileMenu(
                  items: [
                    (
                      'Course Details',
                      () => context.push(AppRoutes.course(course.id)),
                    ),
                    ('Remove Download', onRemove),
                  ],
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}

class _DownloadedBadge extends StatelessWidget {
  const _DownloadedBadge({required this.scale});

  final double scale;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final s = scale;
    return Container(
      padding: EdgeInsets.fromLTRB(5 * s, 3 * s, 8 * s, 3 * s),
      decoration: BoxDecoration(
        color: palette.successSoft,
        borderRadius: BorderRadius.circular(AppRadius.xs),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 16 * s,
            height: 16 * s,
            decoration: BoxDecoration(
              color: palette.success,
              shape: BoxShape.circle,
            ),
            child: Icon(Icons.check_rounded, size: 12 * s, color: Colors.white),
          ),
          SizedBox(width: 5 * s),
          Text(
            'Downloaded',
            style: context.text.labelMedium?.copyWith(
              fontSize: 12 * s,
              fontWeight: FontWeight.w500,
              color: palette.success,
            ),
          ),
        ],
      ),
    );
  }
}

class _Thumb extends StatelessWidget {
  const _Thumb({required this.course, this.width = 72, this.height = 62});
  final Course course;
  final double width;
  final double height;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: width,
      height: height,
      child: CourseThumbnail(
        image: course.image,
        showLabel: false,
        iconScale: 0.34,
        radius: AppRadius.sm,
      ),
    );
  }
}

class _TileMenu extends StatelessWidget {
  const _TileMenu({required this.items});

  final List<(String, VoidCallback)> items;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 34,
      child: PopupMenuButton<int>(
        tooltip: 'More',
        padding: EdgeInsets.zero,
        icon: Icon(Icons.more_vert_rounded, color: context.palette.textPrimary),
        onSelected: (i) => items[i].$2(),
        itemBuilder: (_) => [
          for (var i = 0; i < items.length; i++)
            PopupMenuItem(value: i, child: Text(items[i].$1)),
        ],
      ),
    );
  }
}

class _EmptyNote extends StatelessWidget {
  const _EmptyNote({required this.text});
  final String text;

  @override
  Widget build(BuildContext context) {
    return _Panel(
      child: Row(
        children: [
          Icon(Icons.cloud_download_outlined, color: context.palette.textMuted),
          const SizedBox(width: AppSpacing.sm),
          Expanded(child: Text(text, style: context.text.bodySmall)),
        ],
      ),
    );
  }
}

class _AccessBanner extends StatelessWidget {
  const _AccessBanner();

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final primary = context.colors.primary;
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: palette.primarySoft.withValues(alpha: 0.7),
        borderRadius: BorderRadius.circular(AppRadius.lg),
      ),
      child: Row(
        children: [
          Container(
            width: 46,
            height: 46,
            decoration: BoxDecoration(
              color: context.colors.surface,
              shape: BoxShape.circle,
            ),
            child: Icon(Icons.verified_user_outlined, color: primary, size: 26),
          ),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: Text(
              'Downloaded content will expire if your company access is '
              'removed. As long as you have an active account, you can keep '
              'learning offline.',
              style: context.text.bodySmall?.copyWith(
                fontSize: 11.5,
                height: 1.4,
                color: palette.textPrimary,
              ),
            ),
          ),
          const SizedBox(width: AppSpacing.xs),
          const HandwrittenNote(
            'Learn Today\nAnywhere',
            fontSize: 12,
            underline: true,
            angle: -0.12,
          ),
        ],
      ),
    );
  }
}

class _AddDownloadsTile extends StatelessWidget {
  const _AddDownloadsTile({required this.onTap});

  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final primary = context.colors.primary;
    return Material(
      color: context.colors.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppRadius.lg),
        side: BorderSide(color: primary.withValues(alpha: 0.35)),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.sm),
          child: Row(
            children: [
              Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(
                  color: palette.primarySoft,
                  shape: BoxShape.circle,
                ),
                child: Icon(Icons.add_rounded, color: primary),
              ),
              const SizedBox(width: AppSpacing.sm),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Download More Courses',
                      style: context.text.titleSmall?.copyWith(
                        color: primary,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    Text(
                      'Save your enrolled courses to learn without internet.',
                      style: context.text.bodySmall?.copyWith(fontSize: 11.5),
                    ),
                  ],
                ),
              ),
              Icon(Icons.chevron_right_rounded, color: primary),
            ],
          ),
        ),
      ),
    );
  }
}

class _AddDownloadsSheet extends ConsumerWidget {
  const _AddDownloadsSheet();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final palette = context.palette;
    final summary = ref.watch(learningSummaryProvider).value;
    final saved = {
      for (final d in ref.watch(offlineControllerProvider).value ?? const [])
        d.courseId,
    };
    final usedMb = ref.watch(offlineUsedMbProvider);
    final freeMb = offlineQuotaMb - usedMb;
    final courses = [
      for (final e in summary?.enrolled ?? const <EnrolledCourse>[])
        if (!saved.contains(e.course.id)) e.course,
    ];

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
            Text('Download Courses', style: context.text.titleLarge),
            const SizedBox(height: 2),
            Text(
              '${_gb(freeMb)} free for offline learning',
              style: context.text.bodySmall,
            ),
            const SizedBox(height: AppSpacing.md),
            if (summary == null)
              const Padding(
                padding: EdgeInsets.all(AppSpacing.lg),
                child: Center(child: CircularProgressIndicator()),
              )
            else if (courses.isEmpty) ...[
              Text(
                summary.enrolled.isEmpty
                    ? 'Enroll in a course first, then download it here.'
                    : 'All your enrolled courses are already saved offline.',
                style: context.text.bodyMedium,
              ),
              const SizedBox(height: AppSpacing.md),
              OutlinedButton.icon(
                onPressed: () {
                  Navigator.pop(context);
                  context.push(AppRoutes.courses);
                },
                icon: const Icon(Icons.explore_outlined),
                label: const Text('Explore Courses'),
              ),
            ] else
              Flexible(
                child: ListView.separated(
                  shrinkWrap: true,
                  itemCount: courses.length,
                  separatorBuilder: (_, _) =>
                      const SizedBox(height: AppSpacing.xs),
                  itemBuilder: (_, i) {
                    final c = courses[i];
                    final size = OfflineLimits.sizeFor(c);
                    final fits = size <= freeMb;
                    return Row(
                      children: [
                        SizedBox(
                          width: 56,
                          height: 46,
                          child: CourseThumbnail(
                            image: c.image,
                            showLabel: false,
                            iconScale: 0.32,
                            radius: AppRadius.sm,
                          ),
                        ),
                        const SizedBox(width: AppSpacing.sm),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                c.title,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: context.text.titleSmall,
                              ),
                              Text(
                                '${Formatters.plural(c.lessonCount, 'Lesson')}'
                                '  ·  $size MB',
                                style: context.text.bodySmall?.copyWith(
                                  fontSize: 11.5,
                                  color: fits ? null : palette.error,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: AppSpacing.xs),
                        FilledButton.icon(
                          onPressed: fits
                              ? () => startOfflineDownload(context, ref, c)
                              : null,
                          icon: const Icon(Icons.download_rounded, size: 18),
                          label: const Text('Download'),
                          style: FilledButton.styleFrom(
                            minimumSize: const Size(0, 38),
                            padding: const EdgeInsets.symmetric(horizontal: 12),
                            textStyle: context.text.labelMedium?.copyWith(
                              fontWeight: FontWeight.w600,
                            ),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(AppRadius.sm),
                            ),
                          ),
                        ),
                      ],
                    );
                  },
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _ManageStorageSheet extends ConsumerWidget {
  const _ManageStorageSheet({required this.courses});

  final Map<String, Course> courses;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final palette = context.palette;
    final list = ref.watch(offlineControllerProvider).value ?? const [];
    final usedMb = ref.watch(offlineUsedMbProvider);
    final controller = ref.read(offlineControllerProvider.notifier);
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
            Text('Manage Storage', style: context.text.titleLarge),
            const SizedBox(height: 2),
            Text(
              '${_gb(usedMb)} used of ${_gb(offlineQuotaMb)} · '
              '${_gb(offlineQuotaMb - usedMb)} free',
              style: context.text.bodySmall,
            ),
            const SizedBox(height: AppSpacing.md),
            if (list.isEmpty)
              Text(
                'No offline content on this device.',
                style: context.text.bodyMedium,
              )
            else
              Flexible(
                child: ListView(
                  shrinkWrap: true,
                  children: [
                    for (final d in list)
                      ListTile(
                        contentPadding: EdgeInsets.zero,
                        leading: Icon(
                          d.isComplete
                              ? Icons.download_done_rounded
                              : Icons.downloading_rounded,
                          color: d.isComplete
                              ? palette.success
                              : context.colors.primary,
                        ),
                        title: Text(
                          courses[d.courseId]?.title ?? d.courseId,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                        subtitle: Text(
                          d.isComplete
                              ? '${d.sizeMb} MB'
                              : '${d.downloadedMb} of ${d.sizeMb} MB',
                        ),
                        trailing: TextButton(
                          onPressed: () => controller.remove(d.id),
                          child: const Text('Remove'),
                        ),
                      ),
                  ],
                ),
              ),
            if (list.isNotEmpty) ...[
              const SizedBox(height: AppSpacing.sm),
              OutlinedButton.icon(
                onPressed: () async {
                  await controller.removeAll();
                  if (context.mounted) Navigator.pop(context);
                },
                icon: const Icon(Icons.delete_outline_rounded),
                label: const Text('Remove All Downloads'),
                style: OutlinedButton.styleFrom(
                  foregroundColor: palette.error,
                  side: BorderSide(color: palette.error.withValues(alpha: 0.5)),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _Panel extends StatelessWidget {
  const _Panel({
    required this.child,
    this.padding = const EdgeInsets.all(AppSpacing.md),
  });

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
      ),
      child: child,
    );
  }
}
