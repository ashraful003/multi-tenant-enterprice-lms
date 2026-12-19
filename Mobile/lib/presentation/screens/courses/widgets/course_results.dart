import 'package:flutter/material.dart';

import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/utils/responsive.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../domain/entities/course.dart';
import '../../../widgets/course_card.dart';

class CourseResultsSliver extends StatelessWidget {
  const CourseResultsSliver({super.key, required this.courses});

  final List<Course> courses;

  @override
  Widget build(BuildContext context) {
    final r = context.responsive;
    if (!r.isTablet) {
      return SliverResponsivePadding(
        sliver: SliverList.separated(
          itemCount: courses.length,
          separatorBuilder: (_, _) => const SizedBox(height: AppSpacing.sm),
          itemBuilder: (_, i) => CourseListCard(course: courses[i]),
        ),
      );
    }
    return SliverResponsivePadding(
      sliver: SliverLayoutBuilder(
        builder: (context, constraints) {
          final columns = r.gridColumns(minTileWidth: 260);
          final tileWidth =
              (constraints.crossAxisExtent - (columns - 1) * AppSpacing.md) /
              columns;
          return SliverGrid.builder(
            gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: columns,
              mainAxisSpacing: AppSpacing.md,
              crossAxisSpacing: AppSpacing.md,
              mainAxisExtent: tileWidth * 9 / 16 + 170,
            ),
            itemCount: courses.length,
            itemBuilder: (_, i) => CourseCard(course: courses[i]),
          );
        },
      ),
    );
  }
}
