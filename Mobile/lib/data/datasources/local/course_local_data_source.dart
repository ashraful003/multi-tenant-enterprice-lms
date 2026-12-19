import '../../../core/errors/exceptions.dart';
import '../../models/category_model.dart';
import '../../models/course_model.dart';
import '../../models/lesson_model.dart';
import 'hive_database.dart';

class CourseLocalDataSource {
  CourseLocalDataSource(this._db);

  final HiveDatabase _db;

  List<CourseModel> getCourses() => _db.courses.values.toList();

  CourseModel? getCourse(String id) => _db.courses.get(id);

  List<CourseModel> getCoursesByCategory(String categoryId) =>
      _db.courses.values.where((c) => c.categoryId == categoryId).toList();

  Future<void> saveCourse(CourseModel course) async {
    try {
      await _db.courses.put(course.id, course);
    } catch (e) {
      throw LocalStorageException('Could not save the course.', e);
    }
  }

  Future<void> deleteCourse(String id) async {
    final course = _db.courses.get(id);
    if (course == null) throw RecordNotFoundException('Course $id not found');
    await _db.lessons.deleteAll(course.lessonIds);
    await _db.courses.delete(id);
  }

  List<LessonModel> getLessons(String courseId) {
    final course = _db.courses.get(courseId);
    if (course == null) return const [];
    return course.lessonIds
        .map(_db.lessons.get)
        .whereType<LessonModel>()
        .toList();
  }

  LessonModel? getLesson(String id) => _db.lessons.get(id);

  List<CategoryModel> getCategories() => _db.categories.values.toList();

  CategoryModel? getCategory(String id) => _db.categories.get(id);

  bool get isEmpty => _db.courses.isEmpty;

  Future<void> clear() async {
    await _db.courses.clear();
    await _db.lessons.clear();
    await _db.categories.clear();
  }

  /// The server's list, whole: what it no longer offers leaves the phone too.
  Future<void> replaceAll({
    required List<CategoryModel> categories,
    required List<CourseModel> courses,
    required List<LessonModel> lessons,
  }) async {
    await putAll(categories: categories, courses: courses, lessons: lessons);
    Set<String> ids(Iterable<String> kept) => kept.toSet();
    final keptCategories = ids(categories.map((c) => c.id));
    final keptCourses = ids(courses.map((c) => c.id));
    final keptLessons = ids(lessons.map((l) => l.id));
    await _db.categories.deleteAll(_db.categories.keys.where((k) => !keptCategories.contains(k)).toList());
    await _db.courses.deleteAll(_db.courses.keys.where((k) => !keptCourses.contains(k)).toList());
    await _db.lessons.deleteAll(_db.lessons.keys.where((k) => !keptLessons.contains(k)).toList());
  }

  Future<void> putAll({
    required List<CategoryModel> categories,
    required List<CourseModel> courses,
    required List<LessonModel> lessons,
  }) async {
    try {
      await _db.categories.putAll({for (final c in categories) c.id: c});
      await _db.lessons.putAll({for (final l in lessons) l.id: l});
      await _db.courses.putAll({for (final c in courses) c.id: c});
    } catch (e) {
      throw LocalStorageException('Could not load the course catalogue.', e);
    }
  }
}
