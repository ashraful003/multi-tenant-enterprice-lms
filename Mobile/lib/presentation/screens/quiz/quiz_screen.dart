import 'dart:async';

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
import '../../../core/widgets/proshikhon_logo.dart';
import '../../../core/widgets/state_views.dart';
import '../../../domain/entities/lesson.dart';
import '../../controllers/quiz_controller.dart';
import '../../providers/course_providers.dart';
import '../../widgets/app_header.dart';
import '../../widgets/bookmark_button.dart';
import '../lesson/widgets/lesson_bottom_bar.dart';
import 'widgets/answer_option.dart';

enum _Menu { restart, exit }

class QuizScreen extends ConsumerWidget {
  const QuizScreen({super.key, required this.courseId, required this.lessonId});

  final String courseId;
  final String lessonId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final lesson = ref.watch(lessonByIdProvider(lessonId));
    final loaded = lesson.value;
    if (loaded != null && loaded.questions.isNotEmpty) {
      return _QuizView(lesson: loaded);
    }
    return Scaffold(
      appBar: AppBar(),
      body: AsyncValueView(
        value: lesson,
        onRetry: () => ref.invalidate(lessonByIdProvider(lessonId)),
        data: (_) => const EmptyView(
          title: 'No questions yet',
          message: 'This knowledge check has no questions.',
          icon: Icons.quiz_outlined,
        ),
      ),
    );
  }
}

class _QuizView extends ConsumerStatefulWidget {
  const _QuizView({required this.lesson});

  final Lesson lesson;

  @override
  ConsumerState<_QuizView> createState() => _QuizViewState();
}

class _QuizViewState extends ConsumerState<_QuizView> {
  Timer? _ticker;
  bool _finished = false;

  Lesson get lesson => widget.lesson;

  @override
  void initState() {
    super.initState();
    _startClock();
  }

  @override
  void dispose() {
    _ticker?.cancel();
    super.dispose();
  }

  void _startClock() {
    _ticker?.cancel();
    _ticker = Timer.periodic(const Duration(seconds: 1), (_) {
      if (!mounted || _finished) return;
      final state = ref.read(quizControllerProvider(lesson));
      if (state.remaining(DateTime.now()) == Duration.zero) {
        context.showSnack('Time’s up! Submitting your answers.');
        _submit();
      } else {
        setState(() {});
      }
    });
  }

  void _restart() {
    ref.invalidate(quizControllerProvider(lesson));
    setState(() => _finished = false);
    _startClock();
  }

  Future<void> _onPrimary() async {
    final state = ref.read(quizControllerProvider(lesson));
    final controller = ref.read(quizControllerProvider(lesson).notifier);
    if (!state.isLast) {
      controller.next();
      return;
    }
    if (state.unansweredCount > 0) {
      final ok = await showDialog<bool>(
        context: context,
        builder: (dialog) => AlertDialog(
          title: const Text('Submit quiz?'),
          content: Text(
            'You have ${Formatters.plural(state.unansweredCount, 'unanswered question')}. '
            'Unanswered questions count as incorrect.',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialog, false),
              child: const Text('Keep Answering'),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(dialog, true),
              child: const Text('Submit'),
            ),
          ],
        ),
      );
      if (ok != true) return;
    }
    await _submit();
  }

  Future<void> _submit() async {
    if (_finished) return;
    _finished = true;
    _ticker?.cancel();
    try {
      final result = await ref
          .read(quizControllerProvider(lesson).notifier)
          .submit();
      if (!mounted) return;
      context.pushReplacement(
        AppRoutes.quizResult(lesson.courseId, lesson.id),
        extra: result,
      );
    } catch (e) {
      _finished = false;
      _startClock();
      if (mounted) {
        context.showSnack(messageFromError(e), type: SnackType.error);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(quizControllerProvider(lesson));
    final controller = ref.read(quizControllerProvider(lesson).notifier);
    final course = ref.watch(courseByIdProvider(lesson.courseId)).value;
    final lessons =
        ref.watch(courseLessonsProvider(lesson.courseId)).value ?? const [];
    final sections = <String>[];
    for (final l in lessons) {
      if (!sections.contains(l.section)) sections.add(l.section);
    }
    final module = sections.indexOf(lesson.section) + 1;
    final question = lesson.questions[state.index];
    final total = lesson.questions.length;

    return Scaffold(
      appBar: AppBar(
        titleSpacing: 0,
        leading: IconButton(
          tooltip: 'Back',
          icon: const Icon(Icons.arrow_back_ios_new_rounded, size: 20),
          onPressed: () => context.goBack(AppRoutes.course(lesson.courseId)),
        ),
        title: const Align(
          alignment: Alignment.centerLeft,
          child: ProshikhonLogo(markSize: 32),
        ),
        actions: [
          BookmarkButton(courseId: lesson.courseId),
          PopupMenuButton<_Menu>(
            tooltip: 'More',
            icon: const Icon(Icons.more_vert_rounded),
            onSelected: (a) => switch (a) {
              _Menu.restart => _restart(),
              _Menu.exit => context.goBack(AppRoutes.course(lesson.courseId)),
            },
            itemBuilder: (_) => const [
              PopupMenuItem(value: _Menu.restart, child: Text('Restart Quiz')),
              PopupMenuItem(value: _Menu.exit, child: Text('Exit Quiz')),
            ],
          ),
        ],
      ),
      body: Stack(
        children: [
          const Positioned(
            left: 0,
            right: 0,
            bottom: 0,
            height: 140,
            child: _WaveBackdrop(),
          ),
          ListView(
            padding: const EdgeInsets.only(bottom: AppSpacing.lg),
            children: [
              ResponsiveCenter(
                maxWidth: 760,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    _QuizHeader(
                      title: course?.title ?? lesson.title,
                      subtitle: module > 0
                          ? 'Module $module · Assessment'
                          : 'Assessment',
                      index: state.index,
                      total: total,
                    ),
                    const SizedBox(height: AppSpacing.md),
                    _QuizInfoCard(
                      title: lesson.title,
                      remaining: state.remaining(DateTime.now()),
                    ),
                    const SizedBox(height: AppSpacing.md),
                    _QuestionCard(
                      key: ValueKey(state.index),
                      question: question,
                      selected: state.selected,
                      onSelect: controller.select,
                    ),
                  ],
                ),
              ),
            ],
          ),
        ],
      ),
      bottomNavigationBar: LessonBottomBar(
        primaryLabel: state.isLast ? 'Submit Quiz' : 'Next Question',
        primaryArrow: true,
        busy: state.submitting,
        onPrimary: state.selected < 0 && !state.isLast ? null : _onPrimary,
        onPrevious: state.isFirst ? null : controller.previous,
      ),
    );
  }
}

class _QuizHeader extends StatelessWidget {
  const _QuizHeader({
    required this.title,
    required this.subtitle,
    required this.index,
    required this.total,
  });

  final String title;
  final String subtitle;
  final int index;
  final int total;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final fraction = (index + 1) / total;
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: context.text.titleLarge?.copyWith(
                  fontSize: 18,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                subtitle,
                style: context.text.bodySmall?.copyWith(
                  color: palette.textSecondary,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(width: AppSpacing.md),
        SizedBox(
          width: 130,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                'Question ${index + 1} of $total',
                style: context.text.bodySmall?.copyWith(
                  color: palette.textSecondary,
                  fontSize: 12.5,
                ),
              ),
              const SizedBox(height: 6),
              AppProgressBar(value: fraction, height: 6),
              const SizedBox(height: 4),
              Text(
                '${(fraction * 100).round()}%',
                style: context.text.labelSmall?.copyWith(
                  fontWeight: FontWeight.w600,
                  color: palette.textPrimary,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _QuizInfoCard extends StatelessWidget {
  const _QuizInfoCard({required this.title, required this.remaining});

  final String title;
  final Duration remaining;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final primary = context.colors.primary;
    final low = remaining.inSeconds <= 60;
    final clockColor = low ? palette.error : primary;
    return Container(
      padding: const EdgeInsets.all(AppSpacing.sm),
      decoration: BoxDecoration(
        color: palette.primarySoft.withValues(alpha: 0.7),
        borderRadius: BorderRadius.circular(AppRadius.md),
      ),
      child: Row(
        children: [
          Container(
            width: 50,
            height: 50,
            decoration: BoxDecoration(
              color: primary.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(AppRadius.sm),
            ),
            child: Icon(Icons.edit_note_rounded, color: primary, size: 30),
          ),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: context.text.titleSmall?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  'Test your understanding of the key concepts from this '
                  'module.',
                  style: context.text.bodySmall?.copyWith(fontSize: 11.5),
                ),
              ],
            ),
          ),
          const SizedBox(width: AppSpacing.xs),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
            decoration: BoxDecoration(
              color: context.colors.surface,
              borderRadius: BorderRadius.circular(AppRadius.sm),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.schedule_rounded, color: clockColor, size: 22),
                const SizedBox(width: 6),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text(
                      Formatters.clock(remaining.inSeconds),
                      style: context.text.titleSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                        color: low ? palette.error : palette.textPrimary,
                        fontFeatures: const [FontFeature.tabularFigures()],
                      ),
                    ),
                    Text(
                      'Time Left',
                      style: context.text.labelSmall?.copyWith(fontSize: 10),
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

class _QuestionCard extends StatelessWidget {
  const _QuestionCard({
    super.key,
    required this.question,
    required this.selected,
    required this.onSelect,
  });

  final QuizQuestion question;
  final int selected;
  final ValueChanged<int> onSelect;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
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
          Text(
            question.question,
            style: context.text.titleMedium?.copyWith(
              fontSize: 17,
              fontWeight: FontWeight.w700,
              height: 1.35,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            'Select the best answer.',
            style: context.text.bodySmall?.copyWith(
              color: palette.textSecondary,
            ),
          ),
          const SizedBox(height: AppSpacing.md),
          for (var i = 0; i < question.options.length; i++) ...[
            AnswerOption(
              letter: String.fromCharCode(65 + i),
              text: question.options[i],
              selected: selected == i,
              onTap: () => onSelect(i),
            ),
            const SizedBox(height: AppSpacing.xs),
          ],
          const SizedBox(height: AppSpacing.sm),
          Container(
            padding: const EdgeInsets.all(AppSpacing.sm),
            decoration: BoxDecoration(
              color: palette.primarySoft.withValues(alpha: 0.6),
              borderRadius: BorderRadius.circular(AppRadius.sm),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(
                  Icons.info_outline_rounded,
                  color: context.colors.primary,
                  size: 22,
                ),
                const SizedBox(width: AppSpacing.sm),
                Expanded(
                  child: Text.rich(
                    const TextSpan(
                      children: [
                        TextSpan(
                          text: 'Tip: ',
                          style: TextStyle(fontWeight: FontWeight.w700),
                        ),
                        TextSpan(
                          text:
                              'Read every option before choosing. You can go '
                              'back and change answers until you submit.',
                        ),
                      ],
                    ),
                    style: context.text.bodySmall?.copyWith(
                      fontSize: 11.5,
                      color: palette.textPrimary,
                      height: 1.4,
                    ),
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

class _WaveBackdrop extends StatelessWidget {
  const _WaveBackdrop();

  @override
  Widget build(BuildContext context) {
    return CustomPaint(painter: _WavePainter(context.palette.primarySoft));
  }
}

class _WavePainter extends CustomPainter {
  const _WavePainter(this.color);
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    Path wave(double y, double amp) => Path()
      ..moveTo(0, size.height * y)
      ..cubicTo(
        size.width * 0.3,
        size.height * (y - amp),
        size.width * 0.6,
        size.height * (y + amp),
        size.width,
        size.height * (y - amp * 0.5),
      )
      ..lineTo(size.width, size.height)
      ..lineTo(0, size.height)
      ..close();

    canvas
      ..drawPath(
        wave(0.3, 0.18),
        Paint()..color = color.withValues(alpha: 0.45),
      )
      ..drawPath(
        wave(0.5, 0.14),
        Paint()..color = color.withValues(alpha: 0.7),
      );
  }

  @override
  bool shouldRepaint(_WavePainter old) => old.color != color;
}
