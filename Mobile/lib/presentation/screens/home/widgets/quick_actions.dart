import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/routes/app_routes.dart';
import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/theme/app_palette.dart';
import '../../../../domain/entities/learning_summary.dart';
import '../../../providers/learning_providers.dart';

class QuickActions extends ConsumerWidget {
  const QuickActions({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final palette = context.palette;
    final items = [
      (
        Icons.menu_book_rounded,
        'My Courses',
        context.colors.primary,
        () => context.go(AppRoutes.learning),
      ),
      (
        Icons.assignment_rounded,
        'Assessments',
        palette.success,
        () => _showAssessments(context, ref),
      ),
      (
        Icons.workspace_premium_rounded,
        'Certificates',
        palette.orange,
        () => context.push(AppRoutes.certificates),
      ),
      (
        Icons.download_rounded,
        'Downloads',
        palette.purple,
        () => context.push(AppRoutes.offline),
      ),
      (
        Icons.grid_view_rounded,
        'More',
        palette.textSecondary,
        () => _showMore(context),
      ),
    ];

    return Row(
      children: [
        for (final (icon, label, color, onTap) in items)
          Expanded(
            child: InkWell(
              onTap: onTap,
              borderRadius: BorderRadius.circular(AppRadius.md),
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: AppSpacing.xs),
                child: Column(
                  children: [
                    Container(
                      width: 52,
                      height: 52,
                      decoration: BoxDecoration(
                        color: color.withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(AppRadius.lg),
                      ),
                      child: Icon(icon, color: color, size: 26),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      label,
                      style: context.text.labelSmall?.copyWith(
                        fontSize: 11.5,
                        color: palette.textPrimary,
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
            ),
          ),
      ],
    );
  }

  void _showAssessments(BuildContext context, WidgetRef ref) {
    final summary = ref.read(learningSummaryProvider).value;
    final pending =
        summary?.enrolled.where((e) => !e.progress.isCompleted).toList() ??
        const <EnrolledCourse>[];
    showModalBottomSheet<void>(
      context: context,
      builder: (sheet) => SafeArea(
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
              child: Text('Assessments', style: sheet.text.titleLarge),
            ),
            if (pending.isEmpty)
              Padding(
                padding: const EdgeInsets.all(AppSpacing.lg),
                child: Text(
                  'No pending assessments. Enroll in a course to get '
                  'started.',
                  style: sheet.text.bodyMedium,
                ),
              )
            else
              for (final e in pending)
                ListTile(
                  leading: Icon(
                    Icons.quiz_outlined,
                    color: sheet.colors.primary,
                  ),
                  title: Text(e.course.title),
                  subtitle: Text(
                    'Final knowledge check · ${e.progress.percent}% of course done',
                  ),
                  trailing: const Icon(Icons.chevron_right_rounded),
                  onTap: () {
                    Navigator.pop(sheet);
                    context.push(
                      AppRoutes.lesson(e.course.id, e.course.lessonIds.last),
                    );
                  },
                ),
            const SizedBox(height: AppSpacing.sm),
          ],
        ),
      ),
    );
  }

  void _showMore(BuildContext context) {
    final entries = [
      (Icons.category_rounded, 'Categories', AppRoutes.categories, true),
    ];
    showModalBottomSheet<void>(
      context: context,
      builder: (sheet) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            for (final (icon, label, route, push) in entries)
              ListTile(
                leading: Icon(icon, color: sheet.colors.primary),
                title: Text(label),
                trailing: const Icon(Icons.chevron_right_rounded),
                onTap: () {
                  Navigator.pop(sheet);
                  push ? context.push(route) : context.go(route);
                },
              ),
            const SizedBox(height: AppSpacing.sm),
          ],
        ),
      ),
    );
  }
}
