import 'package:flutter_test/flutter_test.dart';
import 'fixtures/dummy_data.dart';
import 'package:proshikhon/domain/entities/app_notification.dart';
import 'package:proshikhon/domain/entities/certificate.dart';
import 'package:proshikhon/domain/entities/course.dart';
import 'package:proshikhon/domain/entities/course_progress.dart';
import 'package:proshikhon/domain/entities/lesson.dart';
import 'package:proshikhon/domain/entities/user.dart';
import 'package:proshikhon/domain/repositories/certificate_repository.dart';
import 'package:proshikhon/domain/repositories/course_repository.dart';
import 'package:proshikhon/domain/repositories/notification_repository.dart';
import 'package:proshikhon/domain/repositories/progress_repository.dart';
import 'package:proshikhon/domain/usecases/progress_usecases.dart';

class _Courses implements CourseRepository {
  _Courses(this.courses, this.lessons);
  final List<Course> courses;
  final List<Lesson> lessons;

  @override
  Future<Course?> getCourseById(String id) async =>
      courses.where((c) => c.id == id).firstOrNull;
  @override
  Future<List<Lesson>> getLessonsForCourse(String courseId) async =>
      lessons.where((l) => l.courseId == courseId).toList();
  @override
  Future<Lesson?> getLessonById(String id) async =>
      lessons.where((l) => l.id == id).firstOrNull;
  @override
  Future<List<Course>> getCourses() async => courses;
  @override
  Future<List<Course>> getCoursesByCategory(String id) async =>
      courses.where((c) => c.categoryId == id).toList();
  @override
  Future<List<Course>> searchCourses(String q) async => courses;
  @override
  Future<void> saveCourse(Course c) async {}
  @override
  Future<void> deleteCourse(String id) async {}
}

class _Progress implements ProgressRepository {
  final Map<String, CourseProgress> store = {};
  @override
  Future<CourseProgress?> getProgress(String u, String c) async =>
      store['${u}__$c'];
  @override
  Future<void> saveProgress(CourseProgress p) async => store[p.id] = p;
  @override
  Future<List<CourseProgress>> getAllProgress(String u) async =>
      store.values.where((p) => p.userId == u).toList();
  @override
  Future<void> deleteProgress(String u, String c) async =>
      store.remove('${u}__$c');
}

class _Certificates implements CertificateRepository {
  final List<Certificate> store = [];
  @override
  Future<void> saveCertificate(Certificate c) async => store.add(c);
  @override
  Future<Certificate?> getCertificateForCourse(String u, String c) async =>
      store.where((x) => x.userId == u && x.courseId == c).firstOrNull;
  @override
  Future<Certificate?> getCertificateById(String id) async =>
      store.where((x) => x.id == id).firstOrNull;
  @override
  Future<List<Certificate>> getCertificates(String u) async =>
      store.where((x) => x.userId == u).toList();
}

class _Notifications implements NotificationRepository {
  final List<AppNotification> store = [];
  @override
  Future<void> addNotification(AppNotification n) async => store.add(n);
  @override
  Future<List<AppNotification>> getNotifications(String u) async => store;
  @override
  Future<void> markAsRead(String id) async {}
  @override
  Future<void> markAllAsRead(String u) async {}
  @override
  Future<void> deleteNotification(String id) async {}
  @override
  Future<void> ensureSeeded(String u) async {}
}

void main() {
  late _Progress progress;
  late _Certificates certificates;
  late _Notifications notifications;
  late CompleteLesson completeLesson;
  late SubmitQuiz submitQuiz;
  late Course course;
  late List<Lesson> lessons;

  final user = AppUser(
    id: 'u1',
    fullName: 'Test Learner',
    email: 't@example.com',
    phone: '01712345678',
    passwordHash: 'x',
    createdAt: DateTime(2026),
  );

  setUp(() {
    final catalog = DummyData.catalog();
    course = catalog.courses.firstWhere((c) => c.id == 'mobile-app-dev-flutter');
    lessons = catalog.lessons.where((l) => l.courseId == course.id).toList();
    final courses = _Courses(catalog.courses, catalog.lessons);
    progress = _Progress();
    certificates = _Certificates();
    notifications = _Notifications();
    final enroll = EnrollInCourse(progress, courses);
    completeLesson = CompleteLesson(
      progress: progress,
      courses: courses,
      certificates: certificates,
      notifications: notifications,
      enroll: enroll,
    );
    submitQuiz = SubmitQuiz(progress, enroll, completeLesson);
  });

  test('completing a whole module sends a notification', () async {
    final firstModule = lessons.where((l) => l.section == lessons[0].section);
    for (final l in firstModule) {
      await completeLesson(user: user, courseId: course.id, lessonId: l.id);
    }
    expect(
      notifications.store.map((n) => n.type),
      contains(NotificationType.lessonCompleted),
    );
    expect(certificates.store, isEmpty);
  });

  test('failing the quiz keeps the course open', () async {
    final quiz = lessons.last;
    final result = await submitQuiz(
      user: user,
      lesson: quiz,
      answers: List.filled(quiz.questions.length, -1),
      timeTaken: const Duration(minutes: 1),
    );
    expect(result.passed, isFalse);
    final p = await progress.getProgress(user.id, course.id);
    expect(p!.isLessonCompleted(quiz.id), isFalse);
    expect(p.quizScores[quiz.id], 0);
  });

  test(
    'passing the final quiz completes the course and issues a certificate',
    () async {
      for (final l in lessons.where((l) => !l.isQuiz)) {
        await completeLesson(user: user, courseId: course.id, lessonId: l.id);
      }
      final quiz = lessons.last;
      final result = await submitQuiz(
        user: user,
        lesson: quiz,
        answers: [for (final q in quiz.questions) q.correctIndex],
        timeTaken: const Duration(minutes: 2),
      );

      expect(result.passed, isTrue);
      expect(result.percent, 100);
      expect(result.courseCompleted, isTrue);

      final p = await progress.getProgress(user.id, course.id);
      expect(p!.status, ProgressStatus.completed);
      expect(certificates.store, hasLength(1));
      expect(certificates.store.single.recipientName, 'Test Learner');
      expect(certificates.store.single.score, 100);

      await completeLesson(user: user, courseId: course.id, lessonId: quiz.id);
      expect(certificates.store, hasLength(1));
    },
  );
}
