import '../entities/course.dart';
import '../entities/lesson.dart';

abstract class CourseRepository {
  Future<List<Course>> getCourses();
  Future<Course?> getCourseById(String id);
  Future<List<Course>> getCoursesByCategory(String categoryId);
  Future<List<Course>> searchCourses(String query);
  Future<void> saveCourse(Course course);
  Future<void> deleteCourse(String id);

  Future<List<Lesson>> getLessonsForCourse(String courseId);
  Future<Lesson?> getLessonById(String lessonId);
}
