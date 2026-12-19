import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/errors/error_handler.dart';
import '../../../../core/routes/app_routes.dart';
import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/theme/app_palette.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/utils/snackbar_utils.dart';
import '../../../../core/widgets/app_card.dart';
import '../../../../core/widgets/progress_widgets.dart';
import '../../../../domain/entities/course_progress.dart';
import '../../../../domain/entities/learning_summary.dart';
import '../../../../domain/entities/lesson.dart';
import '../../../controllers/bookmark_controller.dart';
import '../../../providers/course_providers.dart';
import '../../../providers/learning_providers.dart';
import '../../../widgets/course_visuals.dart';

enum _CardMenu { details, bookmark }

class LearningCourseCard extends ConsumerWidget {
  const LearningCourseCard({super.key, required this.item});

  final EnrolledCourse item;

  Future<void> _primaryAction(BuildContext context, WidgetRef ref) async {
    final course = item.course;
    if (item.progress.status == ProgressStatus.completed) {
      final cert = await ref.read(
        certificateForCourseProvider(course.id).future,
      );
      if (!context.mounted) return;
      context.push(
        cert != null
            ? AppRoutes.certificate(cert.id)
            : AppRoutes.course(course.id),
      );
      return;
    }
    context.push(AppRoutes.course(course.id));
  }

  Future<void> _onMenu(
    BuildContext context,
    WidgetRef ref,
    _CardMenu action,
  ) async {
    switch (action) {
      case _CardMenu.details:
        context.push(AppRoutes.course(item.course.id));
      case _CardMenu.bookmark:
        try {
          final saved = await ref
              .read(bookmarkControllerProvider.notifier)
              .toggle(item.course.id);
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
  }

  String _meta(List<Lesson>? lessons) {
    final course = item.course;
    final total = course.lessonCount;
    if (item.progress.status == ProgressStatus.inProgress) {
      final nextId = item.nextLessonId;
      final index = nextId == null ? -1 : course.lessonIds.indexOf(nextId);
      final title = lessons
          ?.where((l) => l.id == nextId)
          .map((l) => l.title)
          .firstOrNull;
      final module = 'Module ${index + 1} of $total';
      return title == null ? module : '$module · $title';
    }
    final modules = Formatters.plural(total, 'Module');
    final quizzes = lessons?.where((l) => l.isQuiz).length ?? 0;
    return quizzes == 0
        ? modules
        : '$modules · ${Formatters.plural(quizzes, 'Assessment')}';
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final palette = context.palette;
    final course = item.course;
    final progress = item.progress;
    final status = progress.status;
    final done = status == ProgressStatus.completed;
    final lessons = ref.watch(courseLessonsProvider(course.id)).value;
    final saved = ref.watch(isBookmarkedProvider(course.id));
    final thumb = MediaQuery.sizeOf(context).width < 380 ? 76.0 : 88.0;

    return AppCard(
      padding: const EdgeInsets.all(AppSpacing.sm),
      onTap: () => context.push(AppRoutes.course(course.id)),
      child: Row(
        children: [
          SizedBox.square(
            dimension: thumb,
            child: CourseThumbnail(
              image: course.image,
              showLabel: false,
              iconScale: 0.3,
              radius: AppRadius.sm,
              overlay: Positioned(
                left: 6,
                bottom: 6,
                child: _StatusBadge(status),
              ),
            ),
          ),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: Padding(
                        padding: const EdgeInsets.only(top: 2),
                        child: Text(
                          course.title,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: context.text.titleSmall?.copyWith(
                            fontSize: 15,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ),
                    SizedBox(
                      width: 24,
                      height: 24,
                      child: PopupMenuButton<_CardMenu>(
                        tooltip: 'More',
                        padding: EdgeInsets.zero,
                        iconSize: 20,
                        icon: Icon(
                          Icons.more_vert_rounded,
                          color: palette.textPrimary,
                        ),
                        onSelected: (a) => _onMenu(context, ref, a),
                        itemBuilder: (_) => [
                          const PopupMenuItem(
                            value: _CardMenu.details,
                            child: Text('Course Details'),
                          ),
                          PopupMenuItem(
                            value: _CardMenu.bookmark,
                            child: Text(
                              saved ? 'Remove Bookmark' : 'Save Course',
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 2),
                Text(
                  course.subtitle,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: context.text.bodySmall?.copyWith(fontSize: 12),
                ),
                const SizedBox(height: AppSpacing.xs),
                Row(
                  children: [
                    Expanded(
                      child: LayoutBuilder(
                        builder: (context, c) {
                          final pct = c.maxWidth < 120
                              ? '${progress.percent}%'
                              : '${progress.percent}% completed';
                          final accent = done
                              ? palette.success
                              : context.colors.primary;
                          return Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Expanded(
                                    child: AppProgressBar(
                                      value: progress.fraction,
                                      height: 6,
                                      color: accent,
                                    ),
                                  ),
                                  const SizedBox(width: 6),
                                  Text(
                                    pct,
                                    style: context.text.labelSmall?.copyWith(
                                      fontSize: 10.5,
                                      color: done ? palette.success : null,
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: AppSpacing.xs),
                              Text(
                                _meta(lessons),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: context.text.labelSmall?.copyWith(
                                  fontSize: 10.5,
                                ),
                              ),
                            ],
                          );
                        },
                      ),
                    ),
                    const SizedBox(width: AppSpacing.sm),
                    _ActionButton(
                      status: status,
                      onPressed: () => _primaryAction(context, ref),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _ActionButton extends StatelessWidget {
  const _ActionButton({required this.status, required this.onPressed});

  final ProgressStatus status;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final primary = context.colors.primary;
    final (String label, bool arrow, bool filled) = switch (status) {
      ProgressStatus.inProgress => ('Continue', true, false),
      ProgressStatus.notStarted => ('Start', true, true),
      ProgressStatus.completed => ('View Certificate', false, false),
    };
    final shape = RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(AppRadius.sm),
    );
    const padding = EdgeInsets.symmetric(horizontal: 10);
    final textStyle = context.text.labelMedium?.copyWith(
      fontSize: arrow ? 12.5 : 11.5,
      fontWeight: FontWeight.w600,
    );
    final child = FittedBox(
      fit: BoxFit.scaleDown,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(label, maxLines: 1),
          if (arrow) ...[
            const SizedBox(width: 4),
            const Icon(Icons.arrow_forward_rounded, size: 16),
          ],
        ],
      ),
    );
    return ConstrainedBox(
      constraints: BoxConstraints(
        minWidth: arrow ? 84 : 0,
        maxWidth: arrow ? 100 : 118,
        minHeight: 32,
        maxHeight: 32,
      ),
      child: filled
          ? FilledButton(
              onPressed: onPressed,
              style: FilledButton.styleFrom(
                backgroundColor: primary,
                padding: padding,
                minimumSize: Size.zero,
                shape: shape,
                textStyle: textStyle,
              ),
              child: child,
            )
          : OutlinedButton(
              onPressed: onPressed,
              style: OutlinedButton.styleFrom(
                foregroundColor: primary,
                side: BorderSide(color: primary.withValues(alpha: 0.7)),
                padding: padding,
                minimumSize: Size.zero,
                shape: shape,
                textStyle: textStyle,
              ),
              child: child,
            ),
    );
  }
}

class _StatusBadge extends StatelessWidget {
  const _StatusBadge(this.status);
  final ProgressStatus status;

  @override
  Widget build(BuildContext context) {
    final bg = status == ProgressStatus.completed
        ? context.palette.success
        : Colors.black.withValues(alpha: 0.6);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(AppRadius.xs),
      ),
      child: Text(
        status.label,
        style: const TextStyle(
          color: Colors.white,
          fontSize: 10,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }
}
