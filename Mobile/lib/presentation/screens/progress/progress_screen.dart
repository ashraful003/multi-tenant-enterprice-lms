import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/routes/app_routes.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_dimensions.dart';
import '../../../core/theme/app_palette.dart';
import '../../../core/utils/formatters.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/progress_widgets.dart';
import '../../../core/widgets/state_views.dart';
import '../../../domain/entities/achievement.dart';
import '../../../domain/entities/certificate.dart';
import '../../../domain/entities/course_progress.dart';
import '../../../domain/entities/learning_activity.dart';
import '../../../domain/entities/learning_summary.dart';
import '../../../domain/entities/period_stats.dart';
import '../../../domain/usecases/offline_usecases.dart';
import '../../providers/learning_providers.dart';
import '../../widgets/app_header.dart';
import '../../widgets/course_visuals.dart';
import '../../widgets/handwritten.dart';
import '../home/widgets/home_header.dart';

class ProgressScreen extends ConsumerStatefulWidget {
  const ProgressScreen({super.key});

  @override
  ConsumerState<ProgressScreen> createState() => _ProgressScreenState();
}

class _ProgressScreenState extends ConsumerState<ProgressScreen> {
  StatsPeriod _period = StatsPeriod.month;

  @override
  Widget build(BuildContext context) {
    final summary = ref.watch(learningSummaryProvider);
    final activity =
        ref.watch(learningActivityProvider).value ??
        const LearningActivity.empty();
    final certificates =
        ref.watch(certificatesProvider).value ?? const <Certificate>[];
    final now = DateTime.now();

    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: RefreshIndicator(
          onRefresh: () async => ref
            ..invalidate(learningSummaryProvider)
            ..invalidate(learningActivityProvider)
            ..invalidate(certificatesProvider),
          child: AsyncValueView(
            value: summary,
            onRetry: () => ref.invalidate(learningSummaryProvider),
            data: (s) {
              final streak = activity.streak(now);
              return ListView(
                physics: const AlwaysScrollableScrollPhysics(),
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
                        PageTitle(
                          title: 'My Progress',
                          subtitle:
                              'Track your learning journey and achievements.',
                          trailing: _PeriodMenu(
                            value: _period,
                            onChanged: (p) => setState(() => _period = p),
                          ),
                        ),
                        _OverallCard(
                          summary: s,
                          activity: activity,
                          certificates: certificates,
                          period: _period,
                          now: now,
                        ),
                        const SizedBox(height: AppSpacing.sm),
                        _ActivityAndStreak(
                          activity: activity,
                          streak: streak,
                          now: now,
                        ),
                        const SizedBox(height: AppSpacing.lg),
                        _SectionTitle(
                          title: 'Course Progress',
                          onViewAll: () => context.go(AppRoutes.learning),
                        ),
                        const SizedBox(height: AppSpacing.sm),
                        _CourseProgressList(summary: s),
                        const SizedBox(height: AppSpacing.lg),
                        _SectionTitle(
                          title: 'My Achievements',
                          onViewAll: () => _showAchievements(
                            context,
                            Achievement.evaluate(s, streak: streak),
                          ),
                        ),
                        const SizedBox(height: AppSpacing.sm),
                        _Achievements(
                          items: Achievement.evaluate(s, streak: streak),
                        ),
                        const SizedBox(height: AppSpacing.md),
                        const _MotivationBanner(),
                      ],
                    ),
                  ),
                ],
              );
            },
          ),
        ),
      ),
    );
  }

  void _showAchievements(BuildContext context, List<Achievement> items) {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (sheet) => SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(
            AppSpacing.page,
            0,
            AppSpacing.page,
            AppSpacing.lg,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text('My Achievements', style: sheet.text.titleLarge),
              const SizedBox(height: AppSpacing.md),
              for (final a in items)
                Padding(
                  padding: const EdgeInsets.only(bottom: AppSpacing.md),
                  child: Row(
                    children: [
                      _Medal(id: a.id, unlocked: a.unlocked, size: 52),
                      const SizedBox(width: AppSpacing.md),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(a.title, style: sheet.text.titleSmall),
                            Text(
                              a.unlocked ? a.earnedText : a.description,
                              style: sheet.text.bodySmall,
                            ),
                            const SizedBox(height: 6),
                            AppProgressBar(
                              value: a.progress,
                              height: 6,
                              color: a.unlocked ? sheet.palette.success : null,
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: AppSpacing.sm),
                      Text(
                        a.unlocked
                            ? 'Earned'
                            : '${(a.progress * 100).round()}%',
                        style: sheet.text.labelMedium?.copyWith(
                          color: a.unlocked ? sheet.palette.success : null,
                          fontWeight: FontWeight.w700,
                        ),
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
}

class _PeriodMenu extends StatelessWidget {
  const _PeriodMenu({required this.value, required this.onChanged});

  final StatsPeriod value;
  final ValueChanged<StatsPeriod> onChanged;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final primary = context.colors.primary;
    return PopupMenuButton<StatsPeriod>(
      tooltip: 'Period',
      initialValue: value,
      onSelected: onChanged,
      itemBuilder: (_) => [
        for (final p in StatsPeriod.values)
          PopupMenuItem(value: p, child: Text(p.label)),
      ],
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
        decoration: BoxDecoration(
          color: context.colors.surface,
          borderRadius: BorderRadius.circular(AppRadius.sm),
          border: Border.all(color: palette.border),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.calendar_month_outlined, size: 18, color: primary),
            const SizedBox(width: 6),
            Text(
              value.label,
              style: context.text.labelMedium?.copyWith(
                color: primary,
                fontWeight: FontWeight.w600,
              ),
            ),
            Icon(Icons.keyboard_arrow_down_rounded, size: 20, color: primary),
          ],
        ),
      ),
    );
  }
}

class _OverallCard extends StatelessWidget {
  const _OverallCard({
    required this.summary,
    required this.activity,
    required this.certificates,
    required this.period,
    required this.now,
  });

  final LearningSummary summary;
  final LearningActivity activity;
  final List<Certificate> certificates;
  final StatsPeriod period;
  final DateTime now;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final primary = context.colors.primary;
    final stats = PeriodStats.compute(
      period: period,
      summary: summary,
      certificates: certificates,
      activity: activity,
      now: now,
    );
    final hours = stats.hours;
    final hoursText = hours % 1 == 0
        ? hours.toStringAsFixed(0)
        : hours.toStringAsFixed(1);

    final tiles = <(IconData, String, String?, String)>[
      (
        Icons.menu_book_rounded,
        '${stats.completedCourses}',
        null,
        'Completed Courses',
      ),
      (
        Icons.play_circle_fill_rounded,
        '${stats.inProgressCourses}',
        null,
        'In Progress Courses',
      ),
      (
        Icons.workspace_premium_outlined,
        '${stats.certificates}',
        null,
        'Certificates Earned',
      ),
      (Icons.schedule_rounded, hoursText, 'Hours', 'Total Learning Time'),
    ];

    final ring = ProgressRing(
      value: stats.fraction,
      size: 124,
      strokeWidth: 12,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            Formatters.percent(stats.fraction),
            style: context.text.headlineMedium?.copyWith(
              fontWeight: FontWeight.w800,
            ),
          ),
          Text(
            'Overall\nProgress',
            textAlign: TextAlign.center,
            style: context.text.labelSmall?.copyWith(height: 1.2),
          ),
        ],
      ),
    );

    Widget tile((IconData, String, String?, String) t) => Container(
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.xs,
        vertical: AppSpacing.sm,
      ),
      decoration: BoxDecoration(
        color: palette.primarySoft.withValues(alpha: 0.55),
        borderRadius: BorderRadius.circular(AppRadius.md),
      ),
      child: Row(
        children: [
          Container(
            width: 36,
            height: 36,
            decoration: BoxDecoration(
              color: primary.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(AppRadius.sm),
            ),
            child: Icon(t.$1, color: primary, size: 20),
          ),
          const SizedBox(width: AppSpacing.xs),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerLeft,
                  child: Text.rich(
                    TextSpan(
                      text: t.$2,
                      children: [
                        if (t.$3 != null)
                          TextSpan(
                            text: ' ${t.$3}',
                            style: context.text.labelMedium?.copyWith(
                              fontWeight: FontWeight.w600,
                              color: palette.textSecondary,
                            ),
                          ),
                      ],
                    ),
                    maxLines: 1,
                    style: context.text.titleMedium?.copyWith(
                      fontSize: 18,
                      fontWeight: FontWeight.w800,
                      height: 1.15,
                    ),
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  t.$4,
                  softWrap: true,
                  style: context.text.labelSmall?.copyWith(
                    fontSize: 11,
                    height: 1.25,
                    color: palette.textSecondary,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );

    Widget grid() => Column(
      children: [
        for (var r = 0; r < 2; r++) ...[
          if (r > 0) const SizedBox(height: AppSpacing.xs),
          IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Expanded(child: tile(tiles[r * 2])),
                const SizedBox(width: AppSpacing.xs),
                Expanded(child: tile(tiles[r * 2 + 1])),
              ],
            ),
          ),
        ],
      ],
    );

    return _Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Overall Learning Progress',
                      style: context.text.titleMedium?.copyWith(
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    Text(
                      stats.fraction >= 0.5
                          ? 'You’re doing great! Keep going!'
                          : 'Every lesson counts. Keep going!',
                      style: context.text.bodySmall,
                    ),
                  ],
                ),
              ),
              Icon(Icons.bar_chart_rounded, color: primary, size: 22),
              const SizedBox(width: 4),
              const HandwrittenNote(
                'A Safer\nTomorrow\nTogether',
                fontSize: 10.5,
                angle: -0.12,
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.sm),
          LayoutBuilder(
            builder: (context, c) => c.maxWidth >= 520
                ? Row(
                    children: [
                      ring,
                      const SizedBox(width: AppSpacing.sm),
                      SizedBox(
                        height: 124,
                        child: VerticalDivider(width: 1, color: palette.border),
                      ),
                      const SizedBox(width: AppSpacing.sm),
                      Expanded(child: grid()),
                    ],
                  )
                : Column(
                    children: [
                      ring,
                      const SizedBox(height: AppSpacing.md),
                      grid(),
                    ],
                  ),
          ),
        ],
      ),
    );
  }
}

class _ActivityAndStreak extends StatelessWidget {
  const _ActivityAndStreak({
    required this.activity,
    required this.streak,
    required this.now,
  });

  final LearningActivity activity;
  final int streak;
  final DateTime now;

  @override
  Widget build(BuildContext context) {
    final weekly = _WeeklyActivity(activity: activity, now: now);
    final streakCard = _StreakCard(
      activity: activity,
      streak: streak,
      now: now,
    );
    return LayoutBuilder(
      builder: (context, c) => c.maxWidth >= 560
          ? IntrinsicHeight(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Expanded(child: weekly),
                  const SizedBox(width: AppSpacing.sm),
                  Expanded(child: streakCard),
                ],
              ),
            )
          : Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                weekly,
                const SizedBox(height: AppSpacing.sm),
                streakCard,
              ],
            ),
    );
  }
}

String _minutesLabel(int minutes) {
  if (minutes < 60) return '${minutes}m';
  final m = minutes % 60;
  return m == 0 ? '${minutes ~/ 60}h' : '${minutes ~/ 60}h ${m}m';
}

class _WeeklyActivity extends StatelessWidget {
  const _WeeklyActivity({required this.activity, required this.now});

  final LearningActivity activity;
  final DateTime now;

  static const _days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  static const _chartHeight = 96.0;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final primary = context.colors.primary;
    final week = LearningActivity.weekOf(now);
    final minutes = [for (final d in week) activity.secondsOn(d) ~/ 60];
    final peak = minutes.fold(0, (a, b) => a > b ? a : b);
    final scale = peak < 30 ? 30 : peak;
    final total = activity.weekSeconds(now) ~/ 60;
    final today = LearningActivity.dayOf(now);

    return _Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Text(
                  'Weekly Learning Activity',
                  style: context.text.titleSmall?.copyWith(
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
              const SizedBox(width: 6),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(
                    _minutesLabel(total),
                    style: context.text.titleMedium?.copyWith(
                      color: primary,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  Text(
                    'Total this week',
                    style: context.text.labelSmall?.copyWith(fontSize: 11),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.sm),
          SizedBox(
            height: _chartHeight + 40,
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                for (var i = 0; i < 7; i++)
                  Expanded(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.end,
                      children: [
                        if (minutes[i] > 0)
                          FittedBox(
                            fit: BoxFit.scaleDown,
                            child: Text(
                              _minutesLabel(minutes[i]),
                              style: context.text.labelSmall?.copyWith(
                                fontSize: 10.5,
                              ),
                            ),
                          ),
                        const SizedBox(height: 3),
                        Container(
                          width: 18,
                          height: minutes[i] == 0
                              ? 4
                              : (_chartHeight * minutes[i] / scale).clamp(
                                  6.0,
                                  _chartHeight,
                                ),
                          decoration: BoxDecoration(
                            borderRadius: const BorderRadius.vertical(
                              top: Radius.circular(4),
                            ),
                            color: minutes[i] == 0
                                ? palette.border
                                : minutes[i] == peak
                                ? primary
                                : primary.withValues(alpha: 0.3),
                          ),
                        ),
                        const SizedBox(height: 4),
                        FittedBox(
                          fit: BoxFit.scaleDown,
                          child: Text(
                            _days[i],
                            style: context.text.labelSmall?.copyWith(
                              fontSize: 11.5,
                              fontWeight: week[i] == today
                                  ? FontWeight.w800
                                  : FontWeight.w500,
                              color: week[i] == today
                                  ? palette.textPrimary
                                  : null,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _StreakCard extends StatelessWidget {
  const _StreakCard({
    required this.activity,
    required this.streak,
    required this.now,
  });

  final LearningActivity activity;
  final int streak;
  final DateTime now;

  static const _days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final primary = context.colors.primary;
    final week = LearningActivity.weekOf(now);
    final today = LearningActivity.dayOf(now);

    return _Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            'Learning Streak',
            style: context.text.titleSmall?.copyWith(
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: AppSpacing.xs),
          Row(
            children: [
              ShaderMask(
                blendMode: BlendMode.srcIn,
                shaderCallback: (r) => const LinearGradient(
                  colors: [Color(0xFFFFC53D), Color(0xFFF2551E)],
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                ).createShader(r),
                child: const Icon(
                  Icons.local_fire_department_rounded,
                  size: 46,
                ),
              ),
              const SizedBox(width: AppSpacing.xs),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      streak == 1 ? '1 Day Streak' : '$streak Day Streak',
                      style: context.text.titleMedium?.copyWith(
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    Text(
                      streak > 0
                          ? 'Consistent learning builds a safer tomorrow!'
                          : 'Learn today to start a new streak!',
                      style: context.text.bodySmall?.copyWith(fontSize: 11.5),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.sm),
          Row(
            children: [
              for (var i = 0; i < 7; i++)
                Expanded(
                  child: Column(
                    children: [
                      _DayDot(
                        active: activity.activeOn(week[i]),
                        future: week[i].isAfter(today),
                      ),
                      const SizedBox(height: 3),
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        child: Text(
                          _days[i],
                          style: context.text.labelSmall?.copyWith(
                            fontSize: 10,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
            ],
          ),
          const SizedBox(height: AppSpacing.sm),
          Material(
            color: palette.primarySoft,
            borderRadius: BorderRadius.circular(AppRadius.sm),
            child: InkWell(
              borderRadius: BorderRadius.circular(AppRadius.sm),
              onTap: () => context.go(AppRoutes.learning),
              child: Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: AppSpacing.sm,
                  vertical: 8,
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(
                        streak > 0
                            ? 'Keep it up! You’re on fire! 🔥'
                            : 'Start today’s lesson',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: context.text.labelMedium?.copyWith(
                          color: primary,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                    Icon(Icons.chevron_right_rounded, color: primary, size: 20),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _DayDot extends StatelessWidget {
  const _DayDot({required this.active, required this.future});

  final bool active;
  final bool future;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final primary = context.colors.primary;
    return Container(
      width: 22,
      height: 22,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        color: active ? primary : null,
        border: active
            ? null
            : Border.all(
                color: future ? palette.border : palette.textMuted,
                width: 1.5,
              ),
      ),
      child: active
          ? const Icon(Icons.check_rounded, color: Colors.white, size: 15)
          : null,
    );
  }
}

class _SectionTitle extends StatelessWidget {
  const _SectionTitle({required this.title, required this.onViewAll});

  final String title;
  final VoidCallback onViewAll;

  @override
  Widget build(BuildContext context) {
    final primary = context.colors.primary;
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
        InkWell(
          onTap: onViewAll,
          borderRadius: BorderRadius.circular(AppRadius.sm),
          child: Padding(
            padding: const EdgeInsets.all(4),
            child: Row(
              children: [
                Text(
                  'View All',
                  style: context.text.labelMedium?.copyWith(
                    color: primary,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(width: 4),
                Icon(Icons.arrow_forward_rounded, size: 16, color: primary),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class _CourseProgressList extends StatelessWidget {
  const _CourseProgressList({required this.summary});

  final LearningSummary summary;

  @override
  Widget build(BuildContext context) {
    if (summary.enrolled.isEmpty) {
      return EmptyView(
        icon: Icons.insights_rounded,
        title: 'No progress yet',
        message: 'Enroll in a course and your progress will show up here.',
        actionLabel: 'Explore Courses',
        onAction: () => context.push(AppRoutes.courses),
      );
    }
    final recent = [...summary.enrolled]
      ..sort(
        (a, b) =>
            b.progress.lastAccessedAt.compareTo(a.progress.lastAccessedAt),
      );
    return Column(
      children: [
        for (final e in recent.take(3)) ...[
          _CourseRow(item: e),
          const SizedBox(height: AppSpacing.xs),
        ],
      ],
    );
  }
}

class _CourseRow extends StatelessWidget {
  const _CourseRow({required this.item});
  final EnrolledCourse item;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final primary = context.colors.primary;
    final p = item.progress;
    final course = item.course;
    final (
      String label,
      IconData icon,
      Color fg,
      Color bg,
    ) = switch (p.status) {
      ProgressStatus.completed => (
        'Completed',
        Icons.check_circle_rounded,
        palette.success,
        palette.successSoft,
      ),
      ProgressStatus.inProgress => (
        'In Progress',
        Icons.play_circle_fill_rounded,
        primary,
        palette.primarySoft,
      ),
      ProgressStatus.notStarted => (
        'Not Started',
        Icons.radio_button_unchecked_rounded,
        palette.textSecondary,
        palette.surfaceAlt,
      ),
    };
    void open() => context.push(AppRoutes.courseProgress(course.id));

    return Material(
      color: context.colors.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppRadius.lg),
        side: BorderSide(color: palette.border),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: open,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(
            AppSpacing.sm,
            AppSpacing.sm,
            0,
            AppSpacing.sm,
          ),
          child: Row(
            children: [
              SizedBox(
                width: 64,
                height: 52,
                child: CourseThumbnail(
                  image: course.image,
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
                      course.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: context.text.titleSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    Text(
                      '${Formatters.plural(course.lessonCount, 'Lesson')}  ·  '
                      '${OfflineLimits.sizeFor(course)} MB',
                      style: context.text.bodySmall?.copyWith(fontSize: 11),
                    ),
                    const SizedBox(height: 6),
                    Row(
                      children: [
                        Expanded(
                          child: AppProgressBar(
                            value: p.fraction,
                            height: 6,
                            color: p.isCompleted ? palette.success : primary,
                          ),
                        ),
                        const SizedBox(width: 6),
                        Text(
                          '${p.percent}%',
                          style: context.text.labelMedium?.copyWith(
                            fontWeight: FontWeight.w700,
                            color: palette.textPrimary,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(width: AppSpacing.xs),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
                decoration: BoxDecoration(
                  color: bg,
                  borderRadius: BorderRadius.circular(AppRadius.sm),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(icon, size: 15, color: fg),
                    const SizedBox(width: 4),
                    Text(
                      label,
                      style: context.text.labelSmall?.copyWith(
                        color: fg,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ),
              SizedBox(
                width: 34,
                child: PopupMenuButton<int>(
                  tooltip: 'More',
                  padding: EdgeInsets.zero,
                  icon: Icon(
                    Icons.more_vert_rounded,
                    color: palette.textPrimary,
                  ),
                  onSelected: (i) => switch (i) {
                    0 => open(),
                    _ => context.push(AppRoutes.course(course.id)),
                  },
                  itemBuilder: (_) => const [
                    PopupMenuItem(value: 0, child: Text('View Progress')),
                    PopupMenuItem(value: 1, child: Text('Course Details')),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Achievements extends StatelessWidget {
  const _Achievements({required this.items});
  final List<Achievement> items;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    return _Panel(
      padding: const EdgeInsets.symmetric(
        vertical: AppSpacing.md,
        horizontal: 4,
      ),
      child: IntrinsicHeight(
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            for (var i = 0; i < items.length; i++) ...[
              if (i > 0) VerticalDivider(width: 1, color: palette.border),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 3),
                  child: Column(
                    children: [
                      _Medal(id: items[i].id, unlocked: items[i].unlocked),
                      const SizedBox(height: AppSpacing.xs),
                      Text(
                        items[i].title,
                        textAlign: TextAlign.center,
                        maxLines: 2,
                        style: context.text.labelMedium?.copyWith(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w700,
                          color: palette.textPrimary,
                          height: 1.2,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        items[i].unlocked
                            ? items[i].earnedText
                            : items[i].description,
                        textAlign: TextAlign.center,
                        maxLines: 3,
                        style: context.text.labelSmall?.copyWith(
                          fontSize: 9.5,
                          height: 1.25,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

enum _MedalShape { circle, shield, hexagon }

class _Medal extends StatelessWidget {
  const _Medal({required this.id, required this.unlocked, this.size = 58});

  final String id;
  final bool unlocked;
  final double size;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final (IconData icon, List<Color> colors, _MedalShape shape) = switch (id) {
      'first_course' => (
        Icons.star_rounded,
        const [AppColors.goldLight, AppColors.gold, AppColors.goldDark],
        _MedalShape.circle,
      ),
      'safety_champion' => (
        Icons.menu_book_rounded,
        const [Color(0xFF7CB6FF), Color(0xFF2F7BF5), Color(0xFF1E56C8)],
        _MedalShape.shield,
      ),
      'consistent_learner' => (
        Icons.eco_rounded,
        const [Color(0xFF86E3A5), Color(0xFF2FB463), Color(0xFF1B8A48)],
        _MedalShape.shield,
      ),
      _ => (
        Icons.groups_rounded,
        const [Color(0xFFC8A9FF), Color(0xFF8B5CF6), Color(0xFF6D3FD6)],
        _MedalShape.hexagon,
      ),
    };
    final fill = unlocked
        ? colors
        : [palette.surfaceAlt, palette.border, palette.textMuted];
    return SizedBox.square(
      dimension: size,
      child: Stack(
        alignment: Alignment.center,
        children: [
          CustomPaint(
            size: Size.square(size),
            painter: _MedalPainter(shape: shape, colors: fill),
          ),
          Icon(
            unlocked ? icon : Icons.lock_rounded,
            color: Colors.white,
            size: size * (unlocked ? 0.46 : 0.38),
          ),
        ],
      ),
    );
  }
}

class _MedalPainter extends CustomPainter {
  const _MedalPainter({required this.shape, required this.colors});

  final _MedalShape shape;
  final List<Color> colors;

  Path _path(Size s) {
    final w = s.width;
    final h = s.height;
    return switch (shape) {
      _MedalShape.circle => Path()..addOval(Offset.zero & s),
      _MedalShape.shield =>
        Path()
          ..moveTo(w * 0.5, 0)
          ..lineTo(w * 0.94, h * 0.16)
          ..lineTo(w * 0.9, h * 0.58)
          ..quadraticBezierTo(w * 0.82, h * 0.86, w * 0.5, h)
          ..quadraticBezierTo(w * 0.18, h * 0.86, w * 0.1, h * 0.58)
          ..lineTo(w * 0.06, h * 0.16)
          ..close(),
      _MedalShape.hexagon =>
        Path()
          ..moveTo(w * 0.5, 0)
          ..lineTo(w * 0.94, h * 0.25)
          ..lineTo(w * 0.94, h * 0.75)
          ..lineTo(w * 0.5, h)
          ..lineTo(w * 0.06, h * 0.75)
          ..lineTo(w * 0.06, h * 0.25)
          ..close(),
    };
  }

  @override
  void paint(Canvas canvas, Size size) {
    final outer = _path(size);
    canvas
      ..drawShadow(outer, colors.last.withValues(alpha: 0.5), 3, false)
      ..drawPath(outer, Paint()..color = colors.last);
    final inset = size.width * 0.08;
    canvas.save();
    canvas.translate(inset, inset);
    final innerSize = Size(size.width - inset * 2, size.height - inset * 2);
    canvas.drawPath(
      _path(innerSize),
      Paint()
        ..shader = LinearGradient(
          colors: [colors.first, colors[1]],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ).createShader(Offset.zero & innerSize),
    );
    canvas.restore();
  }

  @override
  bool shouldRepaint(_MedalPainter old) =>
      old.shape != shape || old.colors != colors;
}

class _MotivationBanner extends StatelessWidget {
  const _MotivationBanner();

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: palette.primarySoft.withValues(alpha: 0.7),
        borderRadius: BorderRadius.circular(AppRadius.lg),
      ),
      child: Row(
        children: [
          const Icon(
            Icons.emoji_events_rounded,
            color: AppColors.gold,
            size: 40,
          ),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Small steps create big changes.',
                  style: context.text.titleSmall?.copyWith(
                    fontWeight: FontWeight.w800,
                  ),
                ),
                Text(
                  'Keep learning, keep growing, keep making a safer tomorrow.',
                  style: context.text.bodySmall?.copyWith(fontSize: 11.5),
                ),
              ],
            ),
          ),
          const SizedBox(width: AppSpacing.xs),
          const HandwrittenNote(
            'Learn Today\nAnywhere',
            fontSize: 11.5,
            underline: true,
            angle: -0.12,
          ),
        ],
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
