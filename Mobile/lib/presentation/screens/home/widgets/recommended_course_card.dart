import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/routes/app_routes.dart';
import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/theme/app_palette.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/widgets/app_card.dart';
import '../../../../domain/entities/course.dart';
import '../../../widgets/bookmark_button.dart';
import '../../../widgets/course_visuals.dart';

class RecommendedCourseCard extends StatelessWidget {
  const RecommendedCourseCard({
    super.key,
    required this.course,
    required this.width,
  });

  final Course course;
  final double width;

  static const thumbSize = 56.0;

  static const padding = 10.0;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    return SizedBox(
      width: width,
      child: AppCard(
        padding: const EdgeInsets.all(padding),
        onTap: () => context.push(AppRoutes.course(course.id)),
        child: Stack(
          clipBehavior: Clip.none,
          children: [
            Row(
              children: [
                SizedBox.square(
                  dimension: thumbSize,
                  child: CourseThumbnail(
                    image: course.image,
                    showLabel: false,
                    iconScale: 0.34,
                    radius: AppRadius.sm,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: SizedBox(
                    height: thumbSize,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Padding(
                          padding: const EdgeInsets.only(right: 16),
                          child: Text(
                            course.title,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: context.text.titleSmall?.copyWith(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w600,
                              height: 1.25,
                            ),
                          ),
                        ),
                        Text(
                          Formatters.plural(course.lessonCount, 'Module'),
                          style: context.text.bodySmall?.copyWith(
                            color: palette.textMuted,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
            Positioned(
              top: -14,
              right: -14,
              child: BookmarkButton(courseId: course.id, size: 19),
            ),
          ],
        ),
      ),
    );
  }
}
