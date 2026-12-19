import '../entities/course_progress.dart';

abstract class ProgressRepository {
  Future<List<CourseProgress>> getAllProgress(String userId);
  Future<CourseProgress?> getProgress(String userId, String courseId);
  Future<void> saveProgress(CourseProgress progress);
  Future<void> deleteProgress(String userId, String courseId);
}
