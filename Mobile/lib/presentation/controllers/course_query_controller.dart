import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../domain/entities/course.dart';
import '../../domain/entities/course_query.dart';

class CourseQueryController extends Notifier<CourseQuery> {
  @override
  CourseQuery build() => const CourseQuery();

  void setSearch(String value) => state = state.copyWith(search: value);

  void setCategory(String? categoryId) =>
      state = state.copyWith(categoryId: () => categoryId);

  void setDifficulty(Difficulty? difficulty) =>
      state = state.copyWith(difficulty: () => difficulty);

  void setSort(CourseSort sort) => state = state.copyWith(sort: sort);

  void reset() => state = const CourseQuery();
}

final courseQueryProvider =
    NotifierProvider<CourseQueryController, CourseQuery>(
      CourseQueryController.new,
    );
