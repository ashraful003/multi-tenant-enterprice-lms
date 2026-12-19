import '../../core/constants/app_constants.dart';
import '../../core/errors/failures.dart';
import '../../core/utils/id_generator.dart';
import '../entities/app_notification.dart';
import '../entities/certificate.dart';
import '../entities/course.dart';
import '../entities/course_progress.dart';
import '../entities/learning_summary.dart';
import '../entities/lesson.dart';
import '../entities/user.dart';
import '../repositories/certificate_repository.dart';
import '../repositories/course_repository.dart';
import '../repositories/notification_repository.dart';
import '../repositories/progress_repository.dart';

class GetCourseProgress {
  const GetCourseProgress(this._repo);
  final ProgressRepository _repo;

  Future<CourseProgress?> call(String userId, String courseId) =>
      _repo.getProgress(userId, courseId);
}

class EnrollInCourse {
  const EnrollInCourse(this._progress, this._courses);
  final ProgressRepository _progress;
  final CourseRepository _courses;

  Future<CourseProgress> call(String userId, String courseId) async {
    final existing = await _progress.getProgress(userId, courseId);
    if (existing != null) return existing;

    final course = await _courses.getCourseById(courseId);
    if (course == null) throw const NotFoundFailure('Course not found.');

    final now = DateTime.now();
    final progress = CourseProgress(
      id: IdGenerator.composite(userId, courseId),
      userId: userId,
      courseId: courseId,
      totalLessons: course.lessonCount,
      enrolledAt: now,
      lastAccessedAt: now,
    );
    await _progress.saveProgress(progress);
    return progress;
  }
}

class TrackLessonVisit {
  const TrackLessonVisit(this._progress, this._enroll);
  final ProgressRepository _progress;
  final EnrollInCourse _enroll;

  Future<void> call(String userId, String courseId, String lessonId) async {
    final progress = await _enroll(userId, courseId);
    await _progress.saveProgress(
      progress.copyWith(lastLessonId: lessonId, lastAccessedAt: DateTime.now()),
    );
  }
}

class CompleteLesson {
  const CompleteLesson({
    required this._progress,
    required this._courses,
    required this._certificates,
    required this._notifications,
    required this._enroll,
  });

  final ProgressRepository _progress;
  final CourseRepository _courses;
  final CertificateRepository _certificates;
  final NotificationRepository _notifications;
  final EnrollInCourse _enroll;

  Future<LessonCompletion> call({
    required AppUser user,
    required String courseId,
    required String lessonId,
  }) async {
    final course = await _courses.getCourseById(courseId);
    if (course == null) throw const NotFoundFailure('Course not found.');
    final lessons = await _courses.getLessonsForCourse(courseId);
    final lesson = lessons.where((l) => l.id == lessonId).firstOrNull;
    if (lesson == null) throw const NotFoundFailure('Lesson not found.');

    var progress = await _enroll(user.id, courseId);
    if (progress.isLessonCompleted(lessonId)) {
      return LessonCompletion(progress: progress, courseCompleted: false);
    }

    final now = DateTime.now();
    final completed = [...progress.completedLessonIds, lessonId];
    progress = progress.copyWith(
      totalLessons: course.lessonCount,
      completedLessonIds: completed,
      lastLessonId: lessonId,
      lastAccessedAt: now,
      learningSeconds: progress.learningSeconds + lesson.durationSeconds,
    );

    final courseDone = completed.length >= course.lessonCount;
    String? certificateId;
    if (courseDone) {
      progress = progress.copyWith(completedAt: now);
      certificateId = await _issueCertificate(user, course, progress);
      await _notify(
        user.id,
        'Course completed',
        'You completed "${course.title}". Your certificate is ready to view.',
        NotificationType.certificate,
        courseId,
      );
    } else if (_sectionJustCompleted(lessons, lesson, completed)) {
      await _notify(
        user.id,
        'Module completed',
        'Great work! You finished "${lesson.section}" in ${course.title}.',
        NotificationType.lessonCompleted,
        courseId,
      );
    }

    await _progress.saveProgress(progress);
    return LessonCompletion(
      progress: progress,
      courseCompleted: courseDone,
      certificateId: certificateId,
    );
  }

  bool _sectionJustCompleted(
    List<Lesson> lessons,
    Lesson lesson,
    List<String> completed,
  ) {
    final sectionLessons = lessons.where((l) => l.section == lesson.section);
    return sectionLessons.every((l) => completed.contains(l.id));
  }

  Future<String> _issueCertificate(
    AppUser user,
    Course course,
    CourseProgress progress,
  ) async {
    final existing = await _certificates.getCertificateForCourse(
      user.id,
      course.id,
    );
    if (existing != null) return existing.id;

    final now = DateTime.now();
    final certificate = Certificate(
      id: IdGenerator.generate('cert'),
      userId: user.id,
      courseId: course.id,
      courseTitle: course.title,
      courseSubtitle: course.subtitle,
      recipientName: user.fullName,
      instructor: course.instructor,
      credentialId: credentialIdFor(course.title, now),
      issuedAt: now,
      durationMinutes: course.durationMinutes,
      score: progress.averageQuizScore?.round(),
    );
    await _certificates.saveCertificate(certificate);
    return certificate.id;
  }

  Future<void> _notify(
    String userId,
    String title,
    String message,
    NotificationType type,
    String courseId,
  ) {
    return _notifications.addNotification(
      AppNotification(
        id: IdGenerator.generate('ntf'),
        userId: userId,
        title: title,
        message: message,
        type: type,
        createdAt: DateTime.now(),
        courseId: courseId,
      ),
    );
  }

  static String credentialIdFor(String title, DateTime date) {
    final letters = title
        .split(RegExp(r'[\s&]+'))
        .where((w) => w.isNotEmpty)
        .take(2)
        .map((w) => w[0].toUpperCase())
        .join();
    final serial = (date.millisecondsSinceEpoch % 10000).toString().padLeft(
      4,
      '0',
    );
    return 'PR-$letters-${date.year}-$serial';
  }
}

class SubmitQuiz {
  const SubmitQuiz(this._progress, this._enroll, this._completeLesson);
  final ProgressRepository _progress;
  final EnrollInCourse _enroll;
  final CompleteLesson _completeLesson;

  Future<QuizResult> call({
    required AppUser user,
    required Lesson lesson,
    required List<int> answers,
    required Duration timeTaken,
  }) async {
    if (!lesson.isQuiz || lesson.questions.isEmpty) {
      throw const ValidationFailure('This lesson has no quiz.');
    }
    var correct = 0;
    for (var i = 0; i < lesson.questions.length; i++) {
      if (i < answers.length &&
          answers[i] == lesson.questions[i].correctIndex) {
        correct++;
      }
    }
    final total = lesson.questions.length;
    final percent = (correct * 100 / total).round();
    final passed = percent >= AppConstants.passingQuizScore;

    final progress = await _enroll(user.id, lesson.courseId);
    final best = progress.quizScores[lesson.id] ?? 0;
    await _progress.saveProgress(
      progress.copyWith(
        quizScores: {
          ...progress.quizScores,
          lesson.id: percent > best ? percent : best,
        },
        lastAccessedAt: DateTime.now(),
      ),
    );

    var courseCompleted = false;
    if (passed) {
      final completion = await _completeLesson(
        user: user,
        courseId: lesson.courseId,
        lessonId: lesson.id,
      );
      courseCompleted = completion.courseCompleted;
    }

    return QuizResult(
      courseId: lesson.courseId,
      lessonId: lesson.id,
      total: total,
      correct: correct,
      answers: answers,
      timeTaken: timeTaken,
      passed: passed,
      courseCompleted: courseCompleted,
    );
  }
}

class GetLearningSummary {
  const GetLearningSummary(this._progress, this._courses, this._certificates);
  final ProgressRepository _progress;
  final CourseRepository _courses;
  final CertificateRepository _certificates;

  Future<LearningSummary> call(String userId) async {
    final all = await _progress.getAllProgress(userId);
    final enrolled = <EnrolledCourse>[];
    for (final p in all) {
      final course = await _courses.getCourseById(p.courseId);
      if (course != null) {
        enrolled.add(EnrolledCourse(course: course, progress: p));
      }
    }
    enrolled.sort(
      (a, b) => b.progress.lastAccessedAt.compareTo(a.progress.lastAccessedAt),
    );
    final certificates = await _certificates.getCertificates(userId);
    return LearningSummary(
      enrolled: enrolled,
      certificatesCount: certificates.length,
    );
  }
}
