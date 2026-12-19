import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/errors/failures.dart';
import '../../domain/entities/course_progress.dart';
import '../../domain/entities/learning_summary.dart';
import '../../domain/entities/lesson.dart';
import '../../domain/entities/user.dart';
import '../providers/course_providers.dart';
import '../providers/learning_providers.dart';
import '../providers/usecase_providers.dart';
import 'auth_controller.dart';
import 'notifications_controller.dart';

class LearningController extends Notifier<void> {
  @override
  void build() {}

  AppUser get _user {
    final user = ref.read(currentUserProvider);
    if (user == null) throw const AuthFailure('Please sign in to continue.');
    return user;
  }

  Future<CourseProgress> enroll(String courseId) async {
    final progress = await ref.read(enrollInCourseProvider)(_user.id, courseId);
    _refresh(courseId);
    return progress;
  }

  Future<void> trackVisit(String courseId, String lessonId) async {
    await ref.read(trackLessonVisitProvider)(_user.id, courseId, lessonId);
    _refresh(courseId);
  }

  Future<LessonCompletion> completeLesson(
    String courseId,
    String lessonId,
  ) async {
    final before = await ref.read(courseProgressProvider(courseId).future);
    final result = await ref.read(completeLessonProvider)(
      user: _user,
      courseId: courseId,
      lessonId: lessonId,
    );
    if (!(before?.isLessonCompleted(lessonId) ?? false)) {
      final lesson = await ref.read(lessonByIdProvider(lessonId).future);
      await _logTime(lesson.durationSeconds);
    }
    _refresh(courseId);
    return result;
  }

  Future<void> _logTime(int seconds) async {
    try {
      await ref.read(recordLearningTimeProvider)(_user.id, seconds);
    } catch (_) {
    }
  }

  Future<QuizResult> submitQuiz({
    required Lesson lesson,
    required List<int> answers,
    required Duration timeTaken,
  }) async {
    final result = await ref.read(submitQuizProvider)(
      user: _user,
      lesson: lesson,
      answers: answers,
      timeTaken: timeTaken,
    );
    await _logTime(timeTaken.inSeconds);
    _refresh(lesson.courseId);
    return result;
  }

  void _refresh(String courseId) {
    ref
      ..invalidate(courseProgressProvider(courseId))
      ..invalidate(learningSummaryProvider)
      ..invalidate(learningActivityProvider)
      ..invalidate(dashboardProvider)
      ..invalidate(certificatesProvider)
      ..invalidate(certificateForCourseProvider(courseId))
      ..invalidate(notificationsControllerProvider);
  }
}

final learningControllerProvider = NotifierProvider<LearningController, void>(
  LearningController.new,
);
