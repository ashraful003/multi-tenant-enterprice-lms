import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_constants.dart';
import '../../../core/routes/app_routes.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_dimensions.dart';
import '../../../core/theme/app_palette.dart';
import '../../../core/utils/formatters.dart';
import '../../../core/widgets/app_button.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/progress_widgets.dart';
import '../../../core/widgets/proshikhon_logo.dart';
import '../../../domain/entities/learning_summary.dart';
import '../../../domain/entities/lesson.dart';
import '../../providers/course_providers.dart';
import '../../widgets/app_header.dart';
import '../learning/widgets/keep_going_banner.dart';

class QuizResultScreen extends ConsumerWidget {
  const QuizResultScreen({super.key, required this.result});

  final QuizResult result;

  void _goTo(BuildContext context, Lesson? lesson) {
    final router = GoRouter.of(context);
    if (result.courseCompleted) {
      router.pushReplacement(AppRoutes.courseCompleted(result.courseId));
      return;
    }
    if (router.canPop()) router.pop();
    router.pushReplacement(
      lesson == null
          ? AppRoutes.course(result.courseId)
          : AppRoutes.lesson(result.courseId, lesson.id),
    );
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final lessons =
        ref.watch(courseLessonsProvider(result.courseId)).value ?? const [];
    final index = lessons.indexWhere((l) => l.id == result.lessonId);
    final quiz = index < 0 ? null : lessons[index];
    final nextLesson = index >= 0 && index + 1 < lessons.length
        ? lessons[index + 1]
        : null;
    final nextModule = quiz == null
        ? null
        : lessons
              .skip(index + 1)
              .where((l) => l.section != quiz.section)
              .firstOrNull;

    return Scaffold(
      appBar: AppBar(
        titleSpacing: 0,
        leading: IconButton(
          tooltip: 'Back',
          icon: const Icon(Icons.arrow_back_ios_new_rounded, size: 20),
          onPressed: () => context.goBack(AppRoutes.course(result.courseId)),
        ),
        title: const Align(
          alignment: Alignment.centerLeft,
          child: ProshikhonLogo(markSize: 32),
        ),
        actions: [
          IconButton(
            tooltip: 'Home',
            onPressed: () => context.go(AppRoutes.home),
            icon: const Icon(Icons.home_outlined, size: 26),
          ),
          const SizedBox(width: AppSpacing.xs),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.only(bottom: AppSpacing.lg),
        children: [
          ResponsiveCenter(
            maxWidth: 760,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                _HeroBanner(passed: result.passed),
                const SizedBox(height: AppSpacing.sm),
                _ScoreCard(result: result),
                const SizedBox(height: AppSpacing.sm),
                _NextSteps(
                  passed: result.passed,
                  onReview: () => context.push(
                    AppRoutes.quizReview(result.courseId, result.lessonId),
                    extra: result,
                  ),
                  onRetake: () => context.pushReplacement(
                    AppRoutes.quiz(result.courseId, result.lessonId),
                  ),
                  onNextModule: () => _goTo(context, nextModule ?? nextLesson),
                ),
                const SizedBox(height: AppSpacing.sm),
                const KeepGoingBanner(
                  title: 'You’re making progress!',
                  message:
                      'Complete more modules to earn certificates and build '
                      'a safer tomorrow.',
                  icon: Icons.rocket_launch_rounded,
                ),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(
            AppSpacing.page,
            AppSpacing.xs,
            AppSpacing.page,
            AppSpacing.sm,
          ),
          child: AppButton(
            label: result.courseCompleted
                ? 'Celebrate Course Completion'
                : 'Continue Learning',
            trailingIcon: Icons.arrow_forward_rounded,
            onPressed: () => _goTo(context, nextLesson),
          ),
        ),
      ),
    );
  }
}

class _HeroBanner extends StatelessWidget {
  const _HeroBanner({required this.passed});

  final bool passed;

  static const _asset = 'assets/images/quiz_success_student.png';
  static const _designWidth = 366.0;
  static const _designHeight = 158.0;
  static const _artWidth = 208.0;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, c) {
        final s = (c.maxWidth / _designWidth).clamp(0.0, 1.35);
        return Container(
          height: _designHeight * s,
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(
            color: AppColors.quizHeroBg,
            borderRadius: BorderRadius.circular(AppRadius.lg),
          ),
          child: Stack(
            children: [
              Positioned(
                top: 0,
                right: 0,
                bottom: 0,
                width: _artWidth * s,
                child: ShaderMask(
                  blendMode: BlendMode.dstIn,
                  shaderCallback: (rect) => const LinearGradient(
                    colors: [Colors.transparent, Colors.black],
                    stops: [0, 0.1],
                  ).createShader(rect),
                  child: Image.asset(
                    _asset,
                    fit: BoxFit.cover,
                    alignment: Alignment.centerRight,
                    filterQuality: FilterQuality.high,
                  ),
                ),
              ),
              Padding(
                padding: EdgeInsets.fromLTRB(12 * s, 12 * s, 0, 10 * s),
                child: SizedBox(
                  width: (_designWidth - _artWidth + 20) * s,
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    alignment: Alignment.topLeft,
                    child: SizedBox(
                      width: (_designWidth - _artWidth + 20) * s,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          StatusPill(
                            label: 'Quiz Completed',
                            color: passed
                                ? AppColors.success
                                : AppColors.orange,
                            background: passed
                                ? AppColors.successLight
                                : AppColors.orangeLight,
                          ),
                          SizedBox(height: 10 * s),
                          Text(
                            passed ? 'Great Job!' : 'Keep Practising!',
                            style: TextStyle(
                              color: AppColors.navy,
                              fontSize: (passed ? 27 : 23) * s,
                              fontWeight: FontWeight.w800,
                              height: 1.1,
                            ),
                          ),
                          SizedBox(height: 8 * s),
                          Text(
                            passed
                                ? 'You have successfully completed the '
                                      'assessment for this module.'
                                : 'You need ${AppConstants.passingQuizScore}% '
                                      'to pass. Review and try again.',
                            style: TextStyle(
                              color: AppColors.textSecondary,
                              fontSize: 12.5 * s,
                              height: 1.4,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

class _ScoreCard extends StatelessWidget {
  const _ScoreCard({required this.result});

  final QuizResult result;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final passed = result.passed;
    final accent = passed ? palette.success : palette.orange;
    return _WhiteCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          LayoutBuilder(
            builder: (context, c) {
              final ring = (c.maxWidth * 0.46).clamp(120.0, 170.0);
              return Row(
                children: [
                  ProgressRing(
                    value: result.total == 0
                        ? 0
                        : result.correct / result.total,
                    size: ring,
                    strokeWidth: ring * 0.09,
                    color: accent,
                    trackColor: accent.withValues(alpha: 0.16),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          '${result.correct}/${result.total}',
                          style: context.text.headlineMedium?.copyWith(
                            fontWeight: FontWeight.w800,
                            fontSize: ring * 0.2,
                          ),
                        ),
                        Text(
                          'Correct Answers',
                          style: context.text.bodySmall?.copyWith(
                            color: palette.textPrimary,
                            fontSize: 12,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: AppSpacing.md),
                  Expanded(
                    child: Column(
                      children: [
                        _StatTile(
                          icon: Icons.check_rounded,
                          color: palette.success,
                          value: '${result.correct}',
                          label: 'Correct Answers',
                        ),
                        const SizedBox(height: AppSpacing.xs),
                        _StatTile(
                          icon: Icons.close_rounded,
                          color: palette.error,
                          value: '${result.incorrect}',
                          label: 'Incorrect Answers',
                        ),
                        const SizedBox(height: AppSpacing.xs),
                        _StatTile(
                          icon: Icons.schedule_rounded,
                          color: context.colors.primary,
                          value: Formatters.clock(result.timeTaken.inSeconds),
                          label: 'Time Taken',
                          outlinedIcon: true,
                        ),
                      ],
                    ),
                  ),
                ],
              );
            },
          ),
          const SizedBox(height: AppSpacing.md),
          Container(
            padding: const EdgeInsets.all(AppSpacing.sm),
            decoration: BoxDecoration(
              color: accent.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(AppRadius.md),
            ),
            child: Row(
              children: [
                Icon(
                  passed ? Icons.emoji_events_rounded : Icons.menu_book_rounded,
                  color: passed ? AppColors.gold : palette.orange,
                  size: 32,
                ),
                const SizedBox(width: AppSpacing.sm),
                Expanded(
                  child: Text(
                    passed
                        ? 'Well done! You have a good understanding of the '
                              'key concepts in this module.'
                        : 'Review the explanations, revisit the lessons and '
                              'retake the quiz when you’re ready.',
                    style: context.text.bodyMedium?.copyWith(
                      fontSize: 13,
                      color: palette.textPrimary,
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

class _StatTile extends StatelessWidget {
  const _StatTile({
    required this.icon,
    required this.color,
    required this.value,
    required this.label,
    this.outlinedIcon = false,
  });

  final IconData icon;
  final Color color;
  final String value;
  final String label;

  final bool outlinedIcon;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 9),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.09),
        borderRadius: BorderRadius.circular(AppRadius.sm),
      ),
      child: Row(
        children: [
          Container(
            width: 34,
            height: 34,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: outlinedIcon ? Colors.transparent : color,
              border: outlinedIcon
                  ? Border.all(color: color.withValues(alpha: 0.25), width: 5)
                  : Border.all(color: color.withValues(alpha: 0.2), width: 4),
            ),
            child: Icon(
              icon,
              color: outlinedIcon ? color : Colors.white,
              size: outlinedIcon ? 20 : 17,
            ),
          ),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: FittedBox(
              fit: BoxFit.scaleDown,
              alignment: Alignment.centerLeft,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    value,
                    style: context.text.titleMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  Text(
                    label,
                    style: context.text.labelSmall?.copyWith(fontSize: 11),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _NextSteps extends StatelessWidget {
  const _NextSteps({
    required this.passed,
    required this.onReview,
    required this.onRetake,
    required this.onNextModule,
  });

  final bool passed;
  final VoidCallback onReview;
  final VoidCallback onRetake;
  final VoidCallback onNextModule;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    return _WhiteCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            'Next Steps',
            style: context.text.titleMedium?.copyWith(
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            'Continue learning to build more skills and complete the module.',
            style: context.text.bodySmall,
          ),
          const SizedBox(height: AppSpacing.sm),
          _StepTile(
            icon: Icons.description_outlined,
            color: context.colors.primary,
            title: 'Review Answers',
            subtitle: 'See detailed explanations for each question',
            onTap: onReview,
          ),
          if (!passed) ...[
            const SizedBox(height: AppSpacing.xs),
            _StepTile(
              icon: Icons.refresh_rounded,
              color: palette.orange,
              title: 'Retake Quiz',
              subtitle:
                  'Score ${AppConstants.passingQuizScore}% or more to pass',
              onTap: onRetake,
            ),
          ],
          const SizedBox(height: AppSpacing.xs),
          _StepTile(
            icon: Icons.menu_book_rounded,
            color: palette.success,
            title: 'Continue to Next Module',
            subtitle: 'Move forward and keep learning',
            onTap: onNextModule,
          ),
        ],
      ),
    );
  }
}

class _StepTile extends StatelessWidget {
  const _StepTile({
    required this.icon,
    required this.color,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  final IconData icon;
  final Color color;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    return Material(
      color: context.colors.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppRadius.md),
        side: BorderSide(color: palette.border),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.md),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.sm),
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
                      style: context.text.titleSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    Text(
                      subtitle,
                      style: context.text.bodySmall?.copyWith(fontSize: 11.5),
                    ),
                  ],
                ),
              ),
              Icon(Icons.chevron_right_rounded, color: context.colors.primary),
            ],
          ),
        ),
      ),
    );
  }
}

class _WhiteCard extends StatelessWidget {
  const _WhiteCard({required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    return Container(
      padding: const EdgeInsets.all(AppSpacing.md),
      decoration: BoxDecoration(
        color: context.colors.surface,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: palette.border.withValues(alpha: 0.6)),
        boxShadow: [BoxShadow(color: palette.shadow, blurRadius: 14)],
      ),
      child: child,
    );
  }
}
