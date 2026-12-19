import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/routes/app_routes.dart';
import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/theme/app_palette.dart';
import '../../../../core/widgets/app_button.dart';
import '../../../../core/widgets/app_card.dart';
import '../../../../domain/entities/lesson.dart';
import '../../../providers/learning_providers.dart';
import '../../../widgets/illustration.dart';
import '../../../widgets/stat_tile.dart';

class QuizIntroCard extends ConsumerWidget {
  const QuizIntroCard({
    super.key,
    required this.courseId,
    required this.lesson,
  });

  final String courseId;
  final Lesson lesson;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final progress = ref.watch(courseProgressProvider(courseId)).value;
    final best = progress?.quizScores[lesson.id];
    final passed = progress?.isLessonCompleted(lesson.id) ?? false;
    final palette = context.palette;

    return AppCard(
      padding: const EdgeInsets.all(AppSpacing.lg),
      child: Column(
        children: [
          HeroIllustration(
            icon: Icons.fact_check_rounded,
            size: 150,
            colors: const [Color(0xFF3B82F6), Color(0xFF1D4ED8)],
            orbitIcons: [
              (Icons.check_circle_rounded, palette.success),
              (Icons.lightbulb_rounded, palette.warning),
            ],
          ),
          const SizedBox(height: AppSpacing.md),
          Text(lesson.title, style: context.text.headlineSmall),
          const SizedBox(height: AppSpacing.xs),
          Text(
            lesson.description,
            style: context.text.bodyMedium,
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: AppSpacing.lg),
          Row(
            children: [
              Expanded(
                child: StatTile(
                  icon: Icons.help_outline_rounded,
                  value: '${lesson.questions.length}',
                  label: 'Questions',
                  color: context.colors.primary,
                ),
              ),
              const SizedBox(width: AppSpacing.xs),
              Expanded(
                child: StatTile(
                  icon: Icons.flag_outlined,
                  value: '${AppConstants.passingQuizScore}%',
                  label: 'To pass',
                  color: palette.orange,
                ),
              ),
              const SizedBox(width: AppSpacing.xs),
              Expanded(
                child: StatTile(
                  icon: Icons.emoji_events_outlined,
                  value: best == null ? '—' : '$best%',
                  label: 'Best score',
                  color: palette.success,
                ),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.lg),
          AppButton.cta(
            label: passed ? 'Retake Quiz' : 'Start Quiz',
            onPressed: () => context.push(AppRoutes.quiz(courseId, lesson.id)),
          ),
        ],
      ),
    );
  }
}
