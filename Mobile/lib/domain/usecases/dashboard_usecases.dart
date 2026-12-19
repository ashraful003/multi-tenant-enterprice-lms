import '../entities/course.dart';
import '../entities/course_progress.dart';
import '../entities/learning_summary.dart';
import 'course_usecases.dart';
import 'notification_usecases.dart';
import 'progress_usecases.dart';

class GetDashboardData {
  const GetDashboardData({
    required this._getCourses,
    required this._getCategories,
    required this._getSummary,
    required this._getNotifications,
  });

  final GetCourses _getCourses;
  final GetCategories _getCategories;
  final GetLearningSummary _getSummary;
  final GetNotifications _getNotifications;

  Future<DashboardData> call(String userId) async {
    final courses = await _getCourses();
    final categories = await _getCategories();
    final summary = await _getSummary(userId);
    final notifications = await _getNotifications(userId);

    final enrolledIds = summary.enrolled.map((e) => e.course.id).toSet();

    final continueLearning = summary.enrolled
        .where((e) => e.progress.status != ProgressStatus.completed)
        .take(5)
        .toList();

    final popular = courses.where((c) => c.isPopular).toList()
      ..sort((a, b) => b.learnersCount.compareTo(a.learnersCount));

    return DashboardData(
      featured: courses.where((c) => c.isFeatured).toList(),
      continueLearning: continueLearning,
      popular: popular,
      recommended: _recommend(courses, summary, enrolledIds),
      categories: categories,
      summary: summary,
      unreadNotifications: notifications.where((n) => !n.isRead).length,
    );
  }

  List<Course> _recommend(
    List<Course> courses,
    LearningSummary summary,
    Set<String> enrolledIds,
  ) {
    final interests = summary.enrolled.map((e) => e.course.categoryId).toSet();
    final candidates =
        courses.where((c) => !enrolledIds.contains(c.id)).toList()
          ..sort((a, b) {
            final ai = interests.contains(a.categoryId) ? 1 : 0;
            final bi = interests.contains(b.categoryId) ? 1 : 0;
            if (ai != bi) return bi.compareTo(ai);
            return b.rating.compareTo(a.rating);
          });
    return candidates.take(6).toList();
  }
}
