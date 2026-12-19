import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/routes/app_routes.dart';
import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/theme/app_palette.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/widgets/app_card.dart';
import '../../../../core/widgets/progress_widgets.dart';
import '../../../../domain/entities/learning_summary.dart';
import '../../../../domain/entities/lesson.dart';
import '../../../providers/course_providers.dart';
import '../../../widgets/course_visuals.dart';

class ContinueLearningCard extends ConsumerWidget {
  const ContinueLearningCard({super.key, required this.item});

  final EnrolledCourse item;

  static String lessonHeadline(Lesson lesson) {
    final section = lesson.section.split('·').first.trim();
    return section.startsWith('Module')
        ? '$section: ${lesson.title}'
        : lesson.title;
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final course = item.course;
    final progress = item.progress;
    final nextId = item.nextLessonId;
    final lesson = nextId == null
        ? null
        : ref.watch(lessonByIdProvider(nextId)).value;

    void resume() => context.push(
      nextId == null
          ? AppRoutes.course(course.id)
          : AppRoutes.lesson(course.id, nextId),
    );

    return AppCard(
      padding: const EdgeInsets.all(AppSpacing.sm),
      onTap: resume,
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 118,
            height: 92,
            child: CourseThumbnail(
              image: course.image,
              showLabel: false,
              iconScale: 0.22,
              overlay: Stack(
                children: [
                  Center(
                    child: Container(
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: Colors.black.withValues(alpha: 0.35),
                        border: Border.all(color: Colors.white, width: 2),
                      ),
                      padding: const EdgeInsets.all(4),
                      child: const Icon(
                        Icons.play_arrow_rounded,
                        color: Colors.white,
                        size: 22,
                      ),
                    ),
                  ),
                  if (lesson != null)
                    Positioned(
                      right: 6,
                      bottom: 6,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 6,
                          vertical: 2,
                        ),
                        decoration: BoxDecoration(
                          color: Colors.black.withValues(alpha: 0.65),
                          borderRadius: BorderRadius.circular(AppRadius.xs),
                        ),
                        child: Text(
                          Formatters.clock(lesson.durationSeconds),
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ),
                ],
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
                      child: Text(
                        course.title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: context.text.labelMedium?.copyWith(
                          color: context.colors.primary,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ),
                    SizedBox(
                      width: 24,
                      height: 20,
                      child: PopupMenuButton<String>(
                        padding: EdgeInsets.zero,
                        iconSize: 20,
                        tooltip: 'More',
                        icon: Icon(
                          Icons.more_vert_rounded,
                          color: context.palette.textSecondary,
                        ),
                        onSelected: (_) =>
                            context.push(AppRoutes.course(course.id)),
                        itemBuilder: (_) => const [
                          PopupMenuItem(
                            value: 'details',
                            child: Text('View course details'),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 2),
                Text(
                  lesson == null ? course.subtitle : lessonHeadline(lesson),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: context.text.titleSmall?.copyWith(fontSize: 15),
                ),
                const SizedBox(height: AppSpacing.xs),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '${progress.percent}% completed',
                            style: context.text.labelSmall?.copyWith(
                              color: context.palette.textPrimary,
                            ),
                          ),
                          const SizedBox(height: 4),
                          AppProgressBar(value: progress.fraction, height: 6),
                        ],
                      ),
                    ),
                    const SizedBox(width: AppSpacing.sm),
                    OutlinedButton(
                      onPressed: resume,
                      style: OutlinedButton.styleFrom(
                        minimumSize: const Size(0, 36),
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                        visualDensity: VisualDensity.compact,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(AppRadius.pill),
                        ),
                        textStyle: context.text.labelMedium,
                      ),
                      child: const Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text('Continue'),
                          SizedBox(width: 4),
                          Icon(Icons.arrow_forward_rounded, size: 16),
                        ],
                      ),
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
