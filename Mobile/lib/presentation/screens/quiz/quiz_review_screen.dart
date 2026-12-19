import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/theme/app_dimensions.dart';
import '../../../core/theme/app_palette.dart';
import '../../../core/utils/formatters.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/progress_widgets.dart';
import '../../../core/widgets/state_views.dart';
import '../../../domain/entities/learning_summary.dart';
import '../../../domain/entities/lesson.dart';
import '../../providers/course_providers.dart';
import '../../widgets/app_header.dart';
import 'widgets/answer_option.dart';

class QuizReviewScreen extends ConsumerWidget {
  const QuizReviewScreen({super.key, required this.result});

  final QuizResult result;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final lesson = ref.watch(lessonByIdProvider(result.lessonId));
    return Scaffold(
      appBar: const SimpleAppBar(title: 'Review Answers'),
      body: AsyncValueView(
        value: lesson,
        onRetry: () => ref.invalidate(lessonByIdProvider(result.lessonId)),
        data: (l) => ListView(
          padding: const EdgeInsets.only(bottom: AppSpacing.xl),
          children: [
            ResponsiveCenter(
              maxWidth: 760,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  _Summary(result: result, title: l.title),
                  const SizedBox(height: AppSpacing.lg),
                  Text(
                    'Questions & Answers',
                    style: context.text.titleMedium?.copyWith(
                      fontSize: 17,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: AppSpacing.sm),
                  for (var i = 0; i < l.questions.length; i++) ...[
                    _QuestionReview(
                      number: i + 1,
                      question: l.questions[i],
                      answer: i < result.answers.length
                          ? result.answers[i]
                          : -1,
                    ),
                    const SizedBox(height: AppSpacing.sm),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _Summary extends StatelessWidget {
  const _Summary({required this.result, required this.title});

  final QuizResult result;
  final String title;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final accent = result.passed ? palette.success : palette.orange;
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: palette.primarySoft.withValues(alpha: 0.6),
        borderRadius: BorderRadius.circular(AppRadius.lg),
      ),
      child: Row(
        children: [
          ProgressRing(
            value: result.percent / 100,
            size: 76,
            strokeWidth: 8,
            color: accent,
            trackColor: accent.withValues(alpha: 0.15),
            child: Text(
              '${result.percent}%',
              style: context.text.titleMedium?.copyWith(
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
                  title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: context.text.titleSmall?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 4),
                StatusPill(
                  label: result.passed ? 'Passed' : 'Not passed',
                  color: accent,
                  background: accent.withValues(alpha: 0.12),
                ),
                const SizedBox(height: 6),
                Text(
                  '${result.correct} correct · ${result.incorrect} incorrect · '
                  '${Formatters.clock(result.timeTaken.inSeconds)}',
                  style: context.text.bodySmall,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _QuestionReview extends StatelessWidget {
  const _QuestionReview({
    required this.number,
    required this.question,
    required this.answer,
  });

  final int number;
  final QuizQuestion question;

  final int answer;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final correct = answer == question.correctIndex;
    final skipped = answer < 0;
    final (String status, Color color) = skipped
        ? ('Not answered', palette.textSecondary)
        : correct
        ? ('Correct', palette.success)
        : ('Incorrect', palette.error);

    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: context.colors.surface,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: palette.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Text(
                'Question $number',
                style: context.text.labelMedium?.copyWith(
                  color: palette.textSecondary,
                ),
              ),
              const Spacer(),
              StatusPill(
                label: status,
                icon: skipped
                    ? Icons.remove_circle_outline_rounded
                    : correct
                    ? Icons.check_circle_rounded
                    : Icons.cancel_rounded,
                color: color,
                background: color.withValues(alpha: 0.12),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.xs),
          Text(
            question.question,
            style: context.text.titleSmall?.copyWith(
              fontSize: 15,
              fontWeight: FontWeight.w700,
              height: 1.35,
            ),
          ),
          const SizedBox(height: AppSpacing.sm),
          for (var i = 0; i < question.options.length; i++) ...[
            AnswerOption(
              letter: String.fromCharCode(65 + i),
              text: question.options[i],
              selected: answer == i,
              mark: i == question.correctIndex
                  ? AnswerMark.correct
                  : answer == i
                  ? AnswerMark.wrong
                  : AnswerMark.none,
            ),
            const SizedBox(height: 6),
          ],
          if (question.explanation.isNotEmpty) ...[
            const SizedBox(height: 4),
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
                    Icons.lightbulb_outline_rounded,
                    size: 20,
                    color: context.colors.primary,
                  ),
                  const SizedBox(width: AppSpacing.xs),
                  Expanded(
                    child: Text(
                      question.explanation,
                      style: context.text.bodySmall?.copyWith(
                        color: palette.textPrimary,
                        height: 1.4,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }
}
