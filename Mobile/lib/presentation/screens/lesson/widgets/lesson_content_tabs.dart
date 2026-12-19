import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/routes/app_routes.dart';
import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/theme/app_palette.dart';
import '../../../../core/utils/snackbar_utils.dart';
import '../../../../core/widgets/app_card.dart';
import '../../../../domain/entities/lesson.dart';

class LessonContentTabs extends StatefulWidget {
  const LessonContentTabs({super.key, required this.lesson});

  final Lesson lesson;

  @override
  State<LessonContentTabs> createState() => _LessonContentTabsState();
}

class _LessonContentTabsState extends State<LessonContentTabs> {
  int _tab = 0;

  static const _tabs = [
    (Icons.smart_display_rounded, 'Video'),
    (Icons.description_outlined, 'Notes'),
    (Icons.link_rounded, 'Resources'),
    (Icons.chat_bubble_outline_rounded, 'Discussion'),
  ];

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final primary = context.colors.primary;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            for (var i = 0; i < _tabs.length; i++) ...[
              if (i > 0) const SizedBox(width: 6),
              Expanded(
                flex: i >= 2 ? 6 : 5,
                child: Material(
                  color: _tab == i ? palette.primarySoft : palette.surfaceAlt,
                  borderRadius: BorderRadius.circular(AppRadius.sm),
                  child: InkWell(
                    borderRadius: BorderRadius.circular(AppRadius.sm),
                    onTap: () => setState(() => _tab = i),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 4,
                        vertical: 9,
                      ),
                      child: FittedBox(
                        fit: BoxFit.scaleDown,
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              _tabs[i].$1,
                              size: 17,
                              color: _tab == i
                                  ? primary
                                  : palette.textSecondary,
                            ),
                            const SizedBox(width: 5),
                            Text(
                              _tabs[i].$2,
                              style: context.text.labelMedium?.copyWith(
                                fontSize: 12.5,
                                fontWeight: _tab == i
                                    ? FontWeight.w600
                                    : FontWeight.w500,
                                color: _tab == i
                                    ? primary
                                    : palette.textPrimary,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ],
        ),
        const SizedBox(height: AppSpacing.md),
        AnimatedSwitcher(
          duration: AppDurations.fast,
          child: KeyedSubtree(
            key: ValueKey(_tab),
            child: switch (_tab) {
              0 => _KeyPoints(lesson: widget.lesson),
              1 => _Notes(lesson: widget.lesson),
              2 => const _Resources(),
              _ => const _Discussion(),
            },
          ),
        ),
      ],
    );
  }
}

class _KeyPoints extends StatelessWidget {
  const _KeyPoints({required this.lesson});
  final Lesson lesson;

  @override
  Widget build(BuildContext context) {
    return AppCard(
      elevated: false,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('In this lesson', style: context.text.titleSmall),
          const SizedBox(height: AppSpacing.xs),
          for (final point in lesson.keyPoints)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 4),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(
                    Icons.check_circle_rounded,
                    size: 18,
                    color: context.colors.primary,
                  ),
                  const SizedBox(width: AppSpacing.sm),
                  Expanded(child: Text(point, style: context.text.bodyMedium)),
                ],
              ),
            ),
        ],
      ),
    );
  }
}

class _Notes extends StatelessWidget {
  const _Notes({required this.lesson});
  final Lesson lesson;

  @override
  Widget build(BuildContext context) {
    return AppCard(
      elevated: false,
      child: SelectableText(lesson.content, style: context.text.bodyMedium),
    );
  }
}

class _Resources extends StatelessWidget {
  const _Resources();

  @override
  Widget build(BuildContext context) {
    final items = [
      (Icons.picture_as_pdf_outlined, 'Lesson notes (PDF)'),
      (Icons.slideshow_outlined, 'Slides'),
      (Icons.task_alt_rounded, 'Practice checklist'),
    ];
    return AppCard(
      elevated: false,
      padding: EdgeInsets.zero,
      child: Column(
        children: [
          for (final (icon, title) in items)
            ListTile(
              leading: Icon(icon, color: context.colors.primary),
              title: Text(title),
              subtitle: const Text('Available offline'),
              trailing: const Icon(Icons.chevron_right_rounded),
              onTap: () => context.showSnack(
                'Downloadable resources are coming in a later version.',
              ),
            ),
        ],
      ),
    );
  }
}

class _Discussion extends StatelessWidget {
  const _Discussion();

  @override
  Widget build(BuildContext context) {
    return AppCard(
      elevated: false,
      child: Row(
        children: [
          Icon(Icons.forum_outlined, color: context.colors.primary, size: 30),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Have a question?', style: context.text.titleSmall),
                const SizedBox(height: 2),
                Text(
                  'Ask the community and learn together with other learners.',
                  style: context.text.bodySmall,
                ),
              ],
            ),
          ),
          const SizedBox(width: AppSpacing.xs),
          TextButton(
            onPressed: () => context.go(AppRoutes.community),
            child: const Text('Open'),
          ),
        ],
      ),
    );
  }
}
