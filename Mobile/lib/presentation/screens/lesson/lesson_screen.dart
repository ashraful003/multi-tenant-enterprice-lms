import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/errors/error_handler.dart';
import '../../../core/routes/app_routes.dart';
import '../../../core/theme/app_dimensions.dart';
import '../../../core/theme/app_palette.dart';
import '../../../core/utils/formatters.dart';
import '../../../core/utils/responsive.dart';
import '../../../core/utils/snackbar_utils.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/state_views.dart';
import '../../../domain/entities/course.dart';
import '../../../domain/entities/lesson.dart';
import '../../controllers/learning_controller.dart';
import '../../widgets/offline_download_button.dart';
import '../../providers/course_providers.dart';
import '../../providers/learning_providers.dart';
import '../../widgets/bookmark_button.dart';
import 'widgets/lesson_bottom_bar.dart';
import 'widgets/lesson_content_tabs.dart';
import 'widgets/module_lessons_card.dart';
import 'widgets/quiz_intro_card.dart';
import 'widgets/video_placeholder.dart';

enum _Menu { courseDetails, markComplete }

class LessonScreen extends ConsumerStatefulWidget {
  const LessonScreen({
    super.key,
    required this.courseId,
    required this.lessonId,
  });

  final String courseId;
  final String lessonId;

  @override
  ConsumerState<LessonScreen> createState() => _LessonScreenState();
}

class _LessonScreenState extends ConsumerState<LessonScreen> {
  bool _completing = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      ref
          .read(learningControllerProvider.notifier)
          .trackVisit(widget.courseId, widget.lessonId)
          .catchError((Object _) {});
    });
  }

  void _open(Lesson lesson) {
    context.pushReplacement(AppRoutes.lesson(widget.courseId, lesson.id));
  }

  Future<void> _complete(List<Lesson> lessons, Lesson lesson) async {
    setState(() => _completing = true);
    try {
      final result = await ref
          .read(learningControllerProvider.notifier)
          .completeLesson(widget.courseId, lesson.id);
      if (!mounted) return;
      if (result.courseCompleted) {
        context.pushReplacement(AppRoutes.courseCompleted(widget.courseId));
        return;
      }
      final moduleLessons = lessons.where((l) => l.section == lesson.section);
      final moduleDone = moduleLessons.every(
        (l) => result.progress.isLessonCompleted(l.id),
      );
      if (moduleDone) {
        final sections = <String>[];
        for (final l in lessons) {
          if (!sections.contains(l.section)) sections.add(l.section);
        }
        context.pushReplacement(
          AppRoutes.moduleCompleted(
            widget.courseId,
            sections.indexOf(lesson.section) + 1,
          ),
        );
        return;
      }
      context.showSnack('Lesson completed!', type: SnackType.success);
      final next = _neighbour(lessons, lesson, 1);
      if (next != null) _open(next);
    } catch (e) {
      if (mounted) {
        context.showSnack(messageFromError(e), type: SnackType.error);
      }
    } finally {
      if (mounted) setState(() => _completing = false);
    }
  }

  Lesson? _neighbour(List<Lesson> lessons, Lesson lesson, int delta) {
    final i = lessons.indexWhere((l) => l.id == lesson.id) + delta;
    return (i >= 0 && i < lessons.length) ? lessons[i] : null;
  }

  @override
  Widget build(BuildContext context) {
    final lessonAsync = ref.watch(lessonByIdProvider(widget.lessonId));
    final course = ref.watch(courseByIdProvider(widget.courseId)).value;
    final lessons =
        ref.watch(courseLessonsProvider(widget.courseId)).value ?? const [];
    final progress = ref.watch(courseProgressProvider(widget.courseId)).value;
    final completedIds = progress?.completedLessonIds ?? const <String>[];
    final lesson = lessonAsync.value;
    final completed = lesson != null && completedIds.contains(lesson.id);

    final sections = <String>[];
    for (final l in lessons) {
      if (!sections.contains(l.section)) sections.add(l.section);
    }

    return Scaffold(
      appBar: _LessonAppBar(
        course: course,
        subtitle: lesson == null
            ? null
            : 'Module ${sections.indexOf(lesson.section) + 1} · '
                  '${lesson.section}',
        canComplete: lesson != null && !lesson.isQuiz && !completed,
        onMenu: (action) {
          switch (action) {
            case _Menu.courseDetails:
              context.push(AppRoutes.course(widget.courseId));
            case _Menu.markComplete:
              if (lesson != null) _complete(lessons, lesson);
          }
        },
      ),
      body: AsyncValueView(
        value: lessonAsync,
        onRetry: () => ref.invalidate(lessonByIdProvider(widget.lessonId)),
        data: (lesson) => _LessonBody(
          course: course,
          lesson: lesson,
          lessons: lessons,
          completedIds: completedIds,
          onOpen: _open,
        ),
      ),
      bottomNavigationBar: lesson != null && !lesson.isQuiz
          ? Builder(
              builder: (context) {
                final prev = _neighbour(lessons, lesson, -1);
                final next = _neighbour(lessons, lesson, 1);
                final (String label, VoidCallback? action) = switch (next) {
                  final n? when completed => (
                    LessonBottomBar.nextLabel,
                    () => _open(n),
                  ),
                  _? => (
                    LessonBottomBar.nextLabel,
                    () => _complete(lessons, lesson),
                  ),
                  null when completed => ('Completed', null),
                  null => ('Finish Course', () => _complete(lessons, lesson)),
                };
                return LessonBottomBar(
                  primaryLabel: label,
                  busy: _completing,
                  onPrimary: action,
                  onPrevious: prev == null ? null : () => _open(prev),
                );
              },
            )
          : null,
    );
  }
}

class _LessonAppBar extends StatelessWidget implements PreferredSizeWidget {
  const _LessonAppBar({
    required this.course,
    required this.subtitle,
    required this.canComplete,
    required this.onMenu,
  });

  final Course? course;
  final String? subtitle;
  final bool canComplete;
  final ValueChanged<_Menu> onMenu;

  @override
  Size get preferredSize => const Size.fromHeight(kToolbarHeight + 4);

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    return AppBar(
      toolbarHeight: kToolbarHeight + 4,
      titleSpacing: 0,
      leading: IconButton(
        tooltip: 'Back',
        icon: const Icon(Icons.arrow_back_ios_new_rounded, size: 20),
        onPressed: () => context.canPop()
            ? context.pop()
            : context.go(AppRoutes.course(course?.id ?? '')),
      ),
      title: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            course?.title ?? '',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: context.text.titleMedium?.copyWith(
              fontSize: 16,
              fontWeight: FontWeight.w700,
            ),
          ),
          if (subtitle != null)
            Text(
              subtitle!,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: context.text.bodySmall?.copyWith(
                color: palette.textSecondary,
              ),
            ),
        ],
      ),
      actions: [
        if (course case final c?) OfflineDownloadButton(course: c),
        PopupMenuButton<_Menu>(
          tooltip: 'More',
          icon: const Icon(Icons.more_vert_rounded),
          onSelected: onMenu,
          itemBuilder: (_) => [
            const PopupMenuItem(
              value: _Menu.courseDetails,
              child: Text('Course Details'),
            ),
            if (canComplete)
              const PopupMenuItem(
                value: _Menu.markComplete,
                child: Text('Mark as Complete'),
              ),
          ],
        ),
      ],
    );
  }
}

class _LessonBody extends StatelessWidget {
  const _LessonBody({
    required this.course,
    required this.lesson,
    required this.lessons,
    required this.completedIds,
    required this.onOpen,
  });

  final Course? course;
  final Lesson lesson;
  final List<Lesson> lessons;
  final List<String> completedIds;
  final ValueChanged<Lesson> onOpen;

  static String? _posterFor(Course? course, Lesson lesson) {
    if (lesson.type != LessonType.video) return null;
    final fireSafety =
        course?.title.toLowerCase().contains('fire safety') ?? false;
    return fireSafety ? 'assets/images/lesson_fire_safety_poster.png' : null;
  }

  ModuleLessonState _stateOf(Lesson l) {
    if (l.id == lesson.id) return ModuleLessonState.playing;
    if (completedIds.contains(l.id)) return ModuleLessonState.completed;
    final firstOpen = lessons.indexWhere((x) => !completedIds.contains(x.id));
    final index = lessons.indexWhere((x) => x.id == l.id);
    return firstOpen != -1 && index > firstOpen
        ? ModuleLessonState.locked
        : ModuleLessonState.available;
  }

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final moduleLessons = lessons
        .where((l) => l.section == lesson.section)
        .toList();
    final inModule = moduleLessons.indexWhere((l) => l.id == lesson.id) + 1;
    final completed = completedIds.contains(lesson.id);
    final fullBleed = !context.responsive.isTablet;

    final player = VideoPlaceholder(
      key: ValueKey(lesson.id),
      lesson: lesson,
      image: course?.image,
      poster: _posterFor(course, lesson),
      badge: 'Lesson $inModule of ${moduleLessons.length}',
    );

    return CustomScrollView(
      slivers: [
        if (!lesson.isQuiz && fullBleed) SliverToBoxAdapter(child: player),
        SliverResponsivePadding(
          top: lesson.isQuiz || !fullBleed ? AppSpacing.xs : AppSpacing.md,
          sliver: SliverToBoxAdapter(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (lesson.isQuiz)
                  QuizIntroCard(courseId: lesson.courseId, lesson: lesson)
                else ...[
                  if (!fullBleed) ...[
                    ClipRRect(
                      borderRadius: BorderRadius.circular(AppRadius.lg),
                      child: player,
                    ),
                    const SizedBox(height: AppSpacing.md),
                  ],
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(
                        child: Text(
                          '$inModule. ${lesson.title}',
                          style: context.text.titleLarge?.copyWith(
                            fontSize: 20,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                      const SizedBox(width: AppSpacing.sm),
                      Container(
                        decoration: BoxDecoration(
                          color: palette.surfaceAlt,
                          borderRadius: BorderRadius.circular(AppRadius.sm),
                          border: Border.all(color: palette.border),
                        ),
                        child: BookmarkButton(
                          courseId: lesson.courseId,
                          size: 20,
                        ),
                      ),
                    ],
                  ),
                  if (completed) ...[
                    const SizedBox(height: AppSpacing.xs),
                    StatusPill(
                      label: 'Completed',
                      icon: Icons.check_circle_rounded,
                      color: palette.success,
                      background: palette.successSoft,
                    ),
                  ],
                  const SizedBox(height: AppSpacing.xs),
                  Text(
                    lesson.description,
                    style: context.text.bodyMedium?.copyWith(
                      color: palette.textSecondary,
                      height: 1.45,
                    ),
                  ),
                  const SizedBox(height: AppSpacing.md),
                  LessonContentTabs(lesson: lesson),
                ],
                const SizedBox(height: AppSpacing.lg),
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        'Lessons in this Module',
                        style: context.text.titleMedium?.copyWith(
                          fontSize: 17,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    Text(
                      Formatters.plural(moduleLessons.length, 'Lesson'),
                      style: context.text.bodySmall,
                    ),
                  ],
                ),
                const SizedBox(height: AppSpacing.sm),
              ],
            ),
          ),
        ),
        SliverResponsivePadding(
          bottom: AppSpacing.lg,
          sliver: SliverToBoxAdapter(
            child: ModuleLessonsCard(
              lessons: moduleLessons,
              stateOf: _stateOf,
              onTap: (l, state) {
                if (state == ModuleLessonState.locked) {
                  context.showSnack(
                    'Complete the previous lessons to unlock this one.',
                  );
                } else {
                  onOpen(l);
                }
              },
            ),
          ),
        ),
      ],
    );
  }
}
