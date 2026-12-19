import '../../core/errors/failures.dart';
import '../entities/category.dart';
import '../entities/course.dart';
import '../entities/course_query.dart';
import '../entities/lesson.dart';
import '../repositories/category_repository.dart';
import '../repositories/course_repository.dart';

class GetCourses {
  const GetCourses(this._repo);
  final CourseRepository _repo;

  Future<List<Course>> call() async {
    final courses = await _repo.getCourses();
    if (courses.isEmpty) throw const EmptyDataFailure('No courses found.');
    return courses;
  }
}

class GetCourseById {
  const GetCourseById(this._repo);
  final CourseRepository _repo;

  Future<Course> call(String id) async {
    final course = await _repo.getCourseById(id);
    if (course == null) {
      throw const NotFoundFailure('This course could not be found.');
    }
    return course;
  }
}

class GetCoursesByCategory {
  const GetCoursesByCategory(this._repo);
  final CourseRepository _repo;

  Future<List<Course>> call(String categoryId) =>
      _repo.getCoursesByCategory(categoryId);
}

class SearchCourses {
  const SearchCourses(this._repo);
  final CourseRepository _repo;

  Future<List<Course>> call(CourseQuery query) async {
    final all = await _repo.getCourses();
    return apply(all, query);
  }

  static List<Course> apply(List<Course> courses, CourseQuery query) {
    final q = query.search.trim().toLowerCase();
    final result = courses.where((c) {
      if (query.categoryId != null && c.categoryId != query.categoryId) {
        return false;
      }
      if (query.difficulty != null && c.difficulty != query.difficulty) {
        return false;
      }
      if (q.isEmpty) return true;
      return c.title.toLowerCase().contains(q) ||
          c.instructor.toLowerCase().contains(q) ||
          c.description.toLowerCase().contains(q) ||
          c.tags.any((t) => t.toLowerCase().contains(q));
    }).toList();

    switch (query.sort) {
      case CourseSort.popular:
        result.sort((a, b) => b.learnersCount.compareTo(a.learnersCount));
      case CourseSort.rating:
        result.sort((a, b) => b.rating.compareTo(a.rating));
      case CourseSort.newest:
        result.sort((a, b) => b.createdAt.compareTo(a.createdAt));
      case CourseSort.titleAZ:
        result.sort((a, b) => a.title.compareTo(b.title));
      case CourseSort.shortest:
        result.sort((a, b) => a.durationMinutes.compareTo(b.durationMinutes));
    }
    return result;
  }
}

class GetCourseLessons {
  const GetCourseLessons(this._repo);
  final CourseRepository _repo;

  Future<List<Lesson>> call(String courseId) async {
    final lessons = await _repo.getLessonsForCourse(courseId);
    lessons.sort((a, b) => a.order.compareTo(b.order));
    return lessons;
  }
}

class GetLessonById {
  const GetLessonById(this._repo);
  final CourseRepository _repo;

  Future<Lesson> call(String lessonId) async {
    final lesson = await _repo.getLessonById(lessonId);
    if (lesson == null) {
      throw const NotFoundFailure('This lesson could not be found.');
    }
    return lesson;
  }
}

class GetCategories {
  const GetCategories(this._repo);
  final CategoryRepository _repo;

  Future<List<Category>> call() async {
    final list = await _repo.getCategories();
    list.sort((a, b) => a.order.compareTo(b.order));
    return list;
  }
}

class GetCategoryById {
  const GetCategoryById(this._repo);
  final CategoryRepository _repo;

  Future<Category> call(String id) async {
    final category = await _repo.getCategoryById(id);
    if (category == null) {
      throw const NotFoundFailure('This category could not be found.');
    }
    return category;
  }
}
