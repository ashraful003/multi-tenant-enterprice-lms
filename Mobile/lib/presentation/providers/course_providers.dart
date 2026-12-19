import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../domain/entities/category.dart';
import '../../domain/entities/course.dart';
import '../../domain/entities/lesson.dart';
import '../../domain/usecases/course_usecases.dart';
import '../controllers/course_query_controller.dart';
import 'usecase_providers.dart';

final categoriesProvider = FutureProvider<List<Category>>(
  (ref) => ref.watch(getCategoriesProvider)(),
);

final categoryByIdProvider = FutureProvider.family<Category, String>(
  (ref, id) => ref.watch(getCategoryByIdProvider)(id),
);

final coursesProvider = FutureProvider<List<Course>>(
  (ref) => ref.watch(getCoursesProvider)(),
);

final categoryCourseCountProvider = FutureProvider<Map<String, int>>((
  ref,
) async {
  final courses = await ref.watch(coursesProvider.future);
  final counts = <String, int>{};
  for (final c in courses) {
    counts.update(c.categoryId, (v) => v + 1, ifAbsent: () => 1);
  }
  return counts;
});

final courseByIdProvider = FutureProvider.family<Course, String>(
  (ref, id) => ref.watch(getCourseByIdProvider)(id),
);

final coursesByCategoryProvider = FutureProvider.family<List<Course>, String>(
  (ref, categoryId) => ref.watch(getCoursesByCategoryProvider)(categoryId),
);

final courseLessonsProvider = FutureProvider.family<List<Lesson>, String>(
  (ref, courseId) => ref.watch(getCourseLessonsProvider)(courseId),
);

final lessonByIdProvider = FutureProvider.family<Lesson, String>(
  (ref, lessonId) => ref.watch(getLessonByIdProvider)(lessonId),
);

final filteredCoursesProvider = FutureProvider<List<Course>>((ref) async {
  final query = ref.watch(courseQueryProvider);
  final courses = await ref.watch(coursesProvider.future);
  return SearchCourses.apply(courses, query);
});
