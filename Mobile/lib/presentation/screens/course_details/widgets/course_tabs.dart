import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/routes/app_routes.dart';
import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/theme/app_palette.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/utils/snackbar_utils.dart';
import '../../../../core/widgets/app_card.dart';
import '../../../../core/widgets/state_views.dart';
import '../../../../domain/entities/course.dart';
import '../../../../domain/entities/course_progress.dart';
import '../../../../domain/entities/lesson.dart';
import '../../../providers/learning_providers.dart';
import 'course_overview.dart';
import 'curriculum_section.dart';

class CourseTabs extends StatefulWidget {
  const CourseTabs({
    super.key,
    required this.course,
    required this.lessons,
    this.progress,
  });

  final Course course;
  final AsyncValue<List<Lesson>> lessons;
  final CourseProgress? progress;

  @override
  State<CourseTabs> createState() => _CourseTabsState();
}

class _CourseTabsState extends State<CourseTabs>
    with SingleTickerProviderStateMixin {
  late final _controller = TabController(length: 4, vsync: this)
    ..addListener(() => setState(() {}));

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Widget _lessonsView(Widget Function(List<Lesson>) builder) {
    return widget.lessons.when(
      data: builder,
      loading: () => const Padding(
        padding: EdgeInsets.all(AppSpacing.xl),
        child: LoadingView(),
      ),
      error: (e, _) => ErrorView(error: e),
    );
  }

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final course = widget.course;
    final content = switch (_controller.index) {
      0 => CourseOverview(course: course),
      1 => _lessonsView(
        (list) => CurriculumSection(
          course: course,
          lessons: list,
          progress: widget.progress,
        ),
      ),
      2 => _lessonsView(
        (list) => _AssessmentsTab(
          course: course,
          quizzes: list.where((l) => l.isQuiz).toList(),
          progress: widget.progress,
        ),
      ),
      _ => _lessonsView(
        (list) => _ResourcesTab(
          course: course,
          readings: list.where((l) => l.type == LessonType.reading).toList(),
          progress: widget.progress,
        ),
      ),
    };

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        TabBar(
          controller: _controller,
          labelPadding: EdgeInsets.zero,
          indicatorSize: TabBarIndicatorSize.tab,
          indicatorWeight: 2.5,
          indicatorColor: context.colors.primary,
          dividerColor: palette.border,
          dividerHeight: 1,
          labelColor: context.colors.primary,
          unselectedLabelColor: palette.textSecondary,
          labelStyle: context.text.labelLarge?.copyWith(
            fontSize: 13.5,
            fontWeight: FontWeight.w600,
          ),
          unselectedLabelStyle: context.text.labelLarge?.copyWith(
            fontSize: 13.5,
            fontWeight: FontWeight.w500,
          ),
          tabs: const [
            _TabLabel('Overview'),
            _TabLabel('Modules'),
            _TabLabel('Assessments'),
            _TabLabel('Resources'),
          ],
        ),
        const SizedBox(height: AppSpacing.lg),
        AnimatedSwitcher(
          duration: const Duration(milliseconds: 200),
          child: KeyedSubtree(key: ValueKey(_controller.index), child: content),
        ),
      ],
    );
  }
}

class _TabLabel extends StatelessWidget {
  const _TabLabel(this.text);
  final String text;

  @override
  Widget build(BuildContext context) {
    return Tab(
      height: 42,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 4),
        child: FittedBox(fit: BoxFit.scaleDown, child: Text(text)),
      ),
    );
  }
}

class _AssessmentsTab extends StatelessWidget {
  const _AssessmentsTab({
    required this.course,
    required this.quizzes,
    this.progress,
  });

  final Course course;
  final List<Lesson> quizzes;
  final CourseProgress? progress;

  @override
  Widget build(BuildContext context) {
    if (quizzes.isEmpty) {
      return const EmptyView(
        icon: Icons.fact_check_outlined,
        title: 'No assessments',
        message: 'This course doesn’t have any knowledge checks.',
      );
    }
    final palette = context.palette;
    return Column(
      children: [
        for (final quiz in quizzes) ...[
          _RowTile(
            icon: Icons.fact_check_rounded,
            color: palette.purple,
            title: quiz.title,
            subtitle: Formatters.plural(quiz.questions.length, 'question'),
            trailing: switch (progress?.quizScores[quiz.id]) {
              final score? => _Pill(
                label: '$score%',
                color: score >= 70 ? palette.success : palette.orange,
              ),
              null => Icon(
                Icons.chevron_right_rounded,
                color: palette.textMuted,
              ),
            },
            onTap: () => context.push(AppRoutes.lesson(course.id, quiz.id)),
          ),
          const SizedBox(height: AppSpacing.xs),
        ],
      ],
    );
  }
}

class _ResourcesTab extends ConsumerWidget {
  const _ResourcesTab({
    required this.course,
    required this.readings,
    this.progress,
  });

  final Course course;
  final List<Lesson> readings;
  final CourseProgress? progress;

  Future<void> _openCertificate(BuildContext context, WidgetRef ref) async {
    if (progress?.isCompleted != true) {
      context.showSnack(
        'Complete all modules to unlock your certificate.',
        type: SnackType.info,
      );
      return;
    }
    final cert = await ref.read(certificateForCourseProvider(course.id).future);
    if (!context.mounted) return;
    if (cert != null) context.push(AppRoutes.certificate(cert.id));
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final palette = context.palette;
    if (readings.isEmpty && !course.hasCertificate) {
      return const EmptyView(
        icon: Icons.folder_open_rounded,
        title: 'No resources',
        message: 'Resources for this course will appear here.',
      );
    }
    return Column(
      children: [
        for (final r in readings) ...[
          _RowTile(
            icon: Icons.article_rounded,
            color: context.colors.primary,
            title: r.title,
            subtitle:
                '${LessonType.reading.label} · '
                '${Formatters.durationMinutes((r.durationSeconds / 60).ceil())}',
            trailing: Icon(
              Icons.chevron_right_rounded,
              color: palette.textMuted,
            ),
            onTap: () => context.push(AppRoutes.lesson(course.id, r.id)),
          ),
          const SizedBox(height: AppSpacing.xs),
        ],
        if (course.hasCertificate)
          _RowTile(
            icon: Icons.workspace_premium_rounded,
            color: palette.orange,
            title: 'Certificate of Completion',
            subtitle: progress?.isCompleted == true
                ? 'Earned · tap to view'
                : 'Unlocks when you finish the course',
            trailing: Icon(
              progress?.isCompleted == true
                  ? Icons.chevron_right_rounded
                  : Icons.lock_outline_rounded,
              color: palette.textMuted,
            ),
            onTap: () => _openCertificate(context, ref),
          ),
      ],
    );
  }
}

class _RowTile extends StatelessWidget {
  const _RowTile({
    required this.icon,
    required this.color,
    required this.title,
    required this.subtitle,
    required this.trailing,
    required this.onTap,
  });

  final IconData icon;
  final Color color;
  final String title;
  final String subtitle;
  final Widget trailing;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return AppCard(
      padding: const EdgeInsets.all(AppSpacing.sm),
      onTap: onTap,
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(AppRadius.sm),
            ),
            child: Icon(icon, color: color, size: 22),
          ),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: context.text.titleSmall,
                ),
                const SizedBox(height: 2),
                Text(subtitle, style: context.text.bodySmall),
              ],
            ),
          ),
          const SizedBox(width: AppSpacing.xs),
          trailing,
        ],
      ),
    );
  }
}

class _Pill extends StatelessWidget {
  const _Pill({required this.label, required this.color});
  final String label;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(AppRadius.pill),
      ),
      child: Text(
        label,
        style: context.text.labelMedium?.copyWith(
          color: color,
          fontWeight: FontWeight.w700,
        ),
      ),
    );
  }
}
