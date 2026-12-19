import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/routes/app_routes.dart';
import '../../../core/theme/app_dimensions.dart';
import '../../../core/theme/app_palette.dart';
import '../../../core/utils/formatters.dart';
import '../../../core/utils/responsive.dart';
import '../../../core/utils/snackbar_utils.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/progress_widgets.dart';
import '../../../core/widgets/proshikhon_logo.dart';
import '../../../core/widgets/state_views.dart';
import '../../../domain/entities/course.dart';
import '../../../domain/entities/course_progress.dart';
import '../../../domain/entities/learning_summary.dart';
import '../../../domain/entities/lesson.dart';
import '../../controllers/auth_controller.dart';
import '../../providers/course_providers.dart';
import '../../providers/learning_providers.dart';
import '../../widgets/app_header.dart';
import '../../widgets/course_visuals.dart';
import '../../widgets/handwritten.dart';
import '../../widgets/user_avatar.dart';

enum _ModuleState { completed, current, locked }

enum _ModuleOrder { inOrder, remainingFirst, completedFirst }

extension on _ModuleOrder {
  String get label => switch (this) {
    _ModuleOrder.inOrder => 'In Order',
    _ModuleOrder.remainingFirst => 'Remaining First',
    _ModuleOrder.completedFirst => 'Completed First',
  };
}

class CourseProgressScreen extends ConsumerWidget {
  const CourseProgressScreen({super.key, required this.courseId});

  final String courseId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final course = ref.watch(courseByIdProvider(courseId));
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: AsyncValueView(
          value: course,
          onRetry: () => ref.invalidate(courseByIdProvider(courseId)),
          data: (c) => _Body(course: c),
        ),
      ),
    );
  }
}

class _Body extends ConsumerStatefulWidget {
  const _Body({required this.course});

  final Course course;

  @override
  ConsumerState<_Body> createState() => _BodyState();
}

class _BodyState extends ConsumerState<_Body> {
  _ModuleOrder _order = _ModuleOrder.inOrder;

  Course get course => widget.course;

  @override
  Widget build(BuildContext context) {
    final lessons = ref.watch(courseLessonsProvider(course.id));
    final progress = ref.watch(courseProgressProvider(course.id)).value;
    final certificates =
        ref.watch(learningSummaryProvider).value?.certificatesCount ?? 0;

    final total = progress?.totalLessons ?? course.lessonCount;
    final done = progress?.completedCount ?? 0;

    return ListView(
      padding: const EdgeInsets.only(bottom: AppSpacing.xl),
      children: [
        ResponsiveCenter(
          maxWidth: 760,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const _Header(),
              _Hero(course: course),
              const SizedBox(height: AppSpacing.sm),
              _ProgressCard(
                total: total,
                done: done,
                learningSeconds: progress?.learningSeconds ?? 0,
                averageQuiz: progress?.averageQuizScore,
                certificates: certificates,
              ),
              const SizedBox(height: AppSpacing.lg),
              Row(
                children: [
                  Expanded(
                    child: Text(
                      'All Modules',
                      style: context.text.titleLarge?.copyWith(
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                  _OrderMenu(
                    value: _order,
                    onChanged: (o) => setState(() => _order = o),
                  ),
                ],
              ),
              const SizedBox(height: AppSpacing.sm),
              lessons.when(
                data: (list) => _ModuleList(
                  course: course,
                  lessons: list,
                  progress: progress,
                  order: _order,
                ),
                loading: () => const Padding(
                  padding: EdgeInsets.all(AppSpacing.xl),
                  child: LoadingView(),
                ),
                error: (e, _) => ErrorView(
                  error: e,
                  onRetry: () =>
                      ref.invalidate(courseLessonsProvider(course.id)),
                ),
              ),
              const SizedBox(height: AppSpacing.sm),
              _MottoBanner(course: course),
            ],
          ),
        ),
      ],
    );
  }
}

class _Header extends ConsumerWidget {
  const _Header();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(currentUserProvider);
    final small = context.responsive.isSmallPhone;
    return Padding(
      padding: const EdgeInsets.only(top: AppSpacing.xs, bottom: AppSpacing.xs),
      child: Row(
        children: [
          IconButton(
            tooltip: 'Back',
            onPressed: () => context.goBack(AppRoutes.progress),
            padding: EdgeInsets.zero,
            constraints: const BoxConstraints.tightFor(width: 36, height: 40),
            icon: Icon(
              Icons.arrow_back_rounded,
              color: context.colors.primary,
              size: 26,
            ),
          ),
          const SizedBox(width: AppSpacing.xxs),
          Expanded(
            child: Align(
              alignment: Alignment.centerLeft,
              child: FittedBox(
                fit: BoxFit.scaleDown,
                child: ProshikhonLogo(markSize: small ? 32 : 38),
              ),
            ),
          ),
          IconButton(
            tooltip: 'Search courses',
            onPressed: () => context.push(AppRoutes.courses),
            icon: const Icon(Icons.search_rounded, size: 27),
          ),
          if (user != null)
            InkWell(
              customBorder: const CircleBorder(),
              onTap: () => context.push(AppRoutes.profile),
              child: UserAvatar(
                name: user.fullName,
                colorIndex: user.avatarColorIndex,
                photo: user.photo,
                size: 40,
              ),
            ),
        ],
      ),
    );
  }
}

class _Hero extends StatelessWidget {
  const _Hero({required this.course});

  final Course course;

  static const _asset = 'assets/images/course_modules_worker.png';

  String get _tagline => course.title.toLowerCase().contains('safety')
      ? 'Build knowledge. Stay prepared.\nMake a safer workplace.'
      : 'Build knowledge. Stay prepared.\nGrow your skills every day.';

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, c) {
        final artWidth = (c.maxWidth * 0.46).clamp(140.0, 230.0);
        return Row(
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            Expanded(
              child: Padding(
                padding: const EdgeInsets.only(bottom: AppSpacing.xs),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      course.title,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: context.text.headlineSmall?.copyWith(
                        fontSize: 26,
                        fontWeight: FontWeight.w800,
                        height: 1.15,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      _tagline,
                      style: context.text.bodyMedium?.copyWith(
                        fontSize: 14.5,
                        color: context.palette.textSecondary,
                        height: 1.35,
                      ),
                    ),
                  ],
                ),
              ),
            ),
            SizedBox(
              width: artWidth,
              height: artWidth * 118 / 164,
              child: ShaderMask(
                blendMode: BlendMode.dstIn,
                shaderCallback: (rect) => const LinearGradient(
                  colors: [Colors.transparent, Colors.black],
                  stops: [0, 0.12],
                ).createShader(rect),
                child: Image.asset(
                  _asset,
                  fit: BoxFit.contain,
                  filterQuality: FilterQuality.high,
                ),
              ),
            ),
          ],
        );
      },
    );
  }
}

class _ProgressCard extends StatelessWidget {
  const _ProgressCard({
    required this.total,
    required this.done,
    required this.learningSeconds,
    required this.averageQuiz,
    required this.certificates,
  });

  final int total;
  final int done;
  final int learningSeconds;
  final double? averageQuiz;
  final int certificates;

  String get _time {
    if (learningSeconds < 3600) return Formatters.clock(learningSeconds);
    final h = learningSeconds ~/ 3600;
    final m = (learningSeconds % 3600) ~/ 60;
    return '${h}h ${m}m';
  }

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final fraction = total == 0 ? 0.0 : done / total;
    final stats = [
      (
        Icons.menu_book_rounded,
        context.colors.primary,
        '$done/$total',
        'Modules\nCompleted',
      ),
      (Icons.schedule_rounded, context.colors.primary, _time, 'Learning\nTime'),
      (
        Icons.star_rounded,
        palette.orange,
        averageQuiz == null ? '—' : '${(averageQuiz! / 10).round()}/10',
        'Average\nQuiz Score',
      ),
      (
        Icons.workspace_premium_rounded,
        palette.error,
        '$certificates',
        'Certificates\nEarned',
      ),
    ];
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.sm,
        vertical: AppSpacing.md,
      ),
      decoration: BoxDecoration(
        color: context.colors.surface,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: palette.border),
        boxShadow: [
          BoxShadow(
            color: palette.shadow,
            blurRadius: 16,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              ProgressRing(
                value: fraction,
                size: 76,
                strokeWidth: 8,
                child: Text(
                  '${(fraction * 100).round()}%',
                  style: context.text.titleLarge?.copyWith(
                    fontSize: 19,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
              const SizedBox(width: AppSpacing.md),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Overall Progress',
                      style: context.text.labelMedium?.copyWith(
                        color: palette.textSecondary,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '$done of $total modules completed',
                      style: context.text.titleSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: AppSpacing.xs),
                    _SegmentedBar(total: total, done: done),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.md),
          Divider(height: 1, color: palette.border),
          const SizedBox(height: AppSpacing.sm),
          IntrinsicHeight(
            child: Row(
              children: [
                for (var i = 0; i < stats.length; i++) ...[
                  if (i > 0) VerticalDivider(width: 1, color: palette.border),
                  Expanded(
                    child: Column(
                      children: [
                        Icon(stats[i].$1, color: stats[i].$2, size: 20),
                        const SizedBox(height: 4),
                        Text(
                          stats[i].$3,
                          maxLines: 1,
                          style: context.text.titleSmall?.copyWith(
                            fontSize: 14,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          stats[i].$4,
                          textAlign: TextAlign.center,
                          maxLines: 2,
                          style: context.text.labelSmall?.copyWith(
                            fontSize: 10,
                            height: 1.25,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _SegmentedBar extends StatelessWidget {
  const _SegmentedBar({required this.total, required this.done});

  final int total;
  final int done;

  @override
  Widget build(BuildContext context) {
    if (total == 0 || total > 12) {
      return AppProgressBar(value: total == 0 ? 0 : done / total, height: 8);
    }
    return Row(
      children: [
        for (var i = 0; i < total; i++) ...[
          if (i > 0) const SizedBox(width: 4),
          Expanded(
            child: Container(
              height: 8,
              decoration: BoxDecoration(
                color: i < done
                    ? context.colors.primary
                    : context.palette.border,
                borderRadius: BorderRadius.circular(AppRadius.pill),
              ),
            ),
          ),
        ],
      ],
    );
  }
}

class _OrderMenu extends StatelessWidget {
  const _OrderMenu({required this.value, required this.onChanged});

  final _ModuleOrder value;
  final ValueChanged<_ModuleOrder> onChanged;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    return PopupMenuButton<_ModuleOrder>(
      tooltip: 'Order modules',
      initialValue: value,
      onSelected: onChanged,
      itemBuilder: (_) => [
        for (final o in _ModuleOrder.values)
          PopupMenuItem(value: o, child: Text(o.label)),
      ],
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
        decoration: BoxDecoration(
          color: context.colors.surface,
          borderRadius: BorderRadius.circular(AppRadius.sm),
          border: Border.all(color: palette.border),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              value.label,
              style: context.text.labelMedium?.copyWith(
                color: palette.textPrimary,
                fontWeight: FontWeight.w500,
              ),
            ),
            const SizedBox(width: 6),
            Icon(
              Icons.keyboard_arrow_down_rounded,
              size: 20,
              color: palette.textPrimary,
            ),
          ],
        ),
      ),
    );
  }
}

class _ModuleList extends StatelessWidget {
  const _ModuleList({
    required this.course,
    required this.lessons,
    required this.progress,
    required this.order,
  });

  final Course course;
  final List<Lesson> lessons;
  final CourseProgress? progress;
  final _ModuleOrder order;

  @override
  Widget build(BuildContext context) {
    if (lessons.isEmpty) {
      return const EmptyView(
        icon: Icons.menu_book_outlined,
        title: 'Modules coming soon',
        message: 'This course has no modules yet.',
      );
    }
    final completedIds = progress?.completedLessonIds ?? const <String>[];
    final nextId = progress?.isCompleted == true
        ? null
        : EnrolledCourse.nextLessonIdFor(course, progress);

    _ModuleState stateOf(Lesson l) => completedIds.contains(l.id)
        ? _ModuleState.completed
        : l.id == nextId
        ? _ModuleState.current
        : _ModuleState.locked;

    final numbered = [
      for (var i = 0; i < lessons.length; i++) (i + 1, lessons[i]),
    ];
    int rank(Lesson l) => switch ((order, stateOf(l))) {
      (_ModuleOrder.remainingFirst, _ModuleState.completed) => 1,
      (_ModuleOrder.completedFirst, _ModuleState.completed) => 0,
      (_ModuleOrder.completedFirst, _) => 1,
      _ => 0,
    };
    if (order != _ModuleOrder.inOrder) {
      numbered.sort((a, b) {
        final r = rank(a.$2).compareTo(rank(b.$2));
        return r != 0 ? r : a.$1.compareTo(b.$1);
      });
    }

    return Column(
      children: [
        for (final (number, lesson) in numbered) ...[
          _ModuleTile(
            course: course,
            lesson: lesson,
            number: number,
            state: stateOf(lesson),
          ),
          const SizedBox(height: AppSpacing.xs),
        ],
      ],
    );
  }
}

class _ModuleTile extends StatelessWidget {
  const _ModuleTile({
    required this.course,
    required this.lesson,
    required this.number,
    required this.state,
  });

  final Course course;
  final Lesson lesson;
  final int number;
  final _ModuleState state;

  void _open(BuildContext context) {
    if (state == _ModuleState.locked) {
      context.showSnack('Complete the previous modules to unlock this one.');
      return;
    }
    context.push(AppRoutes.lesson(course.id, lesson.id));
  }

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final primary = context.colors.primary;
    final (
      Color bg,
      Color border,
      Color circleBg,
      Color circleFg,
    ) = switch (state) {
      _ModuleState.completed => (
        palette.successSoft.withValues(alpha: 0.7),
        palette.success.withValues(alpha: 0.2),
        palette.success.withValues(alpha: 0.18),
        palette.success,
      ),
      _ModuleState.current => (
        palette.primarySoft.withValues(alpha: 0.7),
        primary.withValues(alpha: 0.25),
        primary,
        Colors.white,
      ),
      _ModuleState.locked => (
        context.colors.surface,
        palette.border,
        palette.surfaceAlt,
        palette.textPrimary,
      ),
    };
    final (double barValue, Color barColor, String barLabel) = switch (state) {
      _ModuleState.completed => (1.0, palette.success, '100% Completed'),
      _ModuleState.current => (0.1, primary, 'In Progress'),
      _ModuleState.locked => (0.0, palette.border, 'Not Started'),
    };

    final Widget trailing = switch (state) {
      _ModuleState.completed => Column(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          Icon(Icons.check_circle_rounded, color: palette.success, size: 26),
          const SizedBox(height: AppSpacing.xs),
          _SmallButton(
            label: 'Review',
            onTap: () => _open(context),
            soft: true,
          ),
        ],
      ),
      _ModuleState.current => _SmallButton(
        label: 'Continue',
        arrow: true,
        onTap: () => _open(context),
      ),
      _ModuleState.locked => Container(
        width: 36,
        height: 36,
        decoration: BoxDecoration(
          color: palette.surfaceAlt,
          borderRadius: BorderRadius.circular(AppRadius.sm),
        ),
        child: Icon(Icons.lock_rounded, color: palette.textMuted, size: 19),
      ),
    };

    return Material(
      color: bg,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppRadius.md),
        side: BorderSide(color: border),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => _open(context),
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.sm),
          child: Row(
            children: [
              CircleAvatar(
                radius: 16,
                backgroundColor: circleBg,
                child: Text(
                  '$number',
                  style: context.text.titleSmall?.copyWith(
                    color: circleFg,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              const SizedBox(width: AppSpacing.sm),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      lesson.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: context.text.titleSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      lesson.description,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: context.text.bodySmall?.copyWith(fontSize: 11.5),
                    ),
                    const SizedBox(height: 6),
                    Row(
                      children: [
                        Expanded(
                          child: AppProgressBar(
                            value: barValue,
                            height: 6,
                            color: barColor,
                          ),
                        ),
                        const SizedBox(width: AppSpacing.xs),
                        Text(
                          barLabel,
                          style: context.text.labelSmall?.copyWith(
                            fontSize: 10.5,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(width: AppSpacing.sm),
              trailing,
            ],
          ),
        ),
      ),
    );
  }
}

class _SmallButton extends StatelessWidget {
  const _SmallButton({
    required this.label,
    required this.onTap,
    this.arrow = false,
    this.soft = false,
  });

  final String label;
  final VoidCallback onTap;
  final bool arrow;
  final bool soft;

  @override
  Widget build(BuildContext context) {
    final primary = context.colors.primary;
    final fg = soft ? primary : Colors.white;
    return Material(
      color: soft ? context.palette.primarySoft : primary,
      borderRadius: BorderRadius.circular(AppRadius.sm),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(AppRadius.sm),
        child: Padding(
          padding: EdgeInsets.symmetric(
            horizontal: soft ? 14 : 12,
            vertical: soft ? 6 : 9,
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                label,
                style: context.text.labelMedium?.copyWith(
                  color: fg,
                  fontWeight: FontWeight.w600,
                ),
              ),
              if (arrow) ...[
                const SizedBox(width: 6),
                Icon(Icons.arrow_forward_rounded, size: 16, color: fg),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

class _MottoBanner extends StatelessWidget {
  const _MottoBanner({required this.course});

  final Course course;

  String get _motto {
    final parts = course.subtitle
        .split('·')
        .map((p) => p.trim())
        .where((p) => p.isNotEmpty);
    return parts.isEmpty ? course.title : '${parts.join('. ')}.';
  }

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final art = CourseVisuals.artFor(course.image);
    final accent = art.colors.first;
    return Container(
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        color: palette.primarySoft.withValues(alpha: 0.6),
        borderRadius: BorderRadius.circular(AppRadius.lg),
      ),
      child: Stack(
        children: [
          Positioned(
            right: 0,
            top: 0,
            bottom: 0,
            width: 120,
            child: CustomPaint(
              painter: _WavePainter(accent.withValues(alpha: 0.12)),
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(AppSpacing.md),
            child: Row(
              children: [
                Icon(art.icon, color: accent, size: 40),
                const SizedBox(width: AppSpacing.sm),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '“$_motto”',
                        style: context.text.titleSmall?.copyWith(
                          fontFamily: 'serif',
                          fontStyle: FontStyle.italic,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        'Learning together is everyone’s responsibility.',
                        style: context.text.bodySmall?.copyWith(fontSize: 11.5),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: AppSpacing.xs),
                const HandwrittenNote(
                  'Safe\nWorkplaces\nStronger\nCommunities',
                  fontSize: 11,
                  angle: -0.1,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _WavePainter extends CustomPainter {
  const _WavePainter(this.color);
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final path = Path()
      ..moveTo(size.width * 0.35, 0)
      ..cubicTo(
        size.width * 0.05,
        size.height * 0.35,
        size.width * 0.45,
        size.height * 0.7,
        size.width * 0.15,
        size.height,
      )
      ..lineTo(size.width, size.height)
      ..lineTo(size.width, 0)
      ..close();
    canvas.drawPath(path, Paint()..color = color);
  }

  @override
  bool shouldRepaint(_WavePainter old) => old.color != color;
}
