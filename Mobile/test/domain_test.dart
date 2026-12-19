import 'package:flutter_test/flutter_test.dart';
import 'package:proshikhon/core/utils/password_hasher.dart';
import 'package:proshikhon/core/utils/validators.dart';
import 'fixtures/dummy_data.dart';
import 'package:proshikhon/domain/entities/course.dart';
import 'package:proshikhon/domain/entities/course_progress.dart';
import 'package:proshikhon/domain/entities/course_query.dart';
import 'package:proshikhon/domain/entities/learning_summary.dart';
import 'package:proshikhon/domain/usecases/course_usecases.dart';
import 'package:proshikhon/domain/usecases/progress_usecases.dart';

void main() {
  group('Validators', () {
    test('email', () {
      expect(Validators.email('demo@proshikhon.com'), isNull);
      expect(Validators.email('user@gmail.com'), isNull);
      expect(Validators.email('user@outlook.com'), isNull);
      expect(Validators.email('not-an-email'), isNotNull);
    });

    test('Bangladeshi phone numbers', () {
      expect(Validators.phone('01712345678'), isNull);
      expect(Validators.phone('+8801712345678'), isNull);
      expect(Validators.phone('0171234'), isNotNull);
    });

    test('password strength', () {
      expect(Validators.password('Demo@1234'), isNull);
      expect(Validators.password('weakpass'), isNotNull);
      expect(PasswordRules.score('Demo@1234'), 4);
    });
  });

  test('PasswordHasher verifies only the right password', () {
    final hash = PasswordHasher.hash('Secret123');
    expect(hash.contains('Secret123'), isFalse);
    expect(PasswordHasher.verify('Secret123', hash), isTrue);
    expect(PasswordHasher.verify('secret123', hash), isFalse);
  });

  group('Seed catalogue', () {
    final catalog = DummyData.catalog();

    test('has 10 categories and at least 10 courses', () {
      expect(DummyData.categories.length, 10);
      expect(catalog.courses.length, greaterThanOrEqualTo(10));
    });

    test('every course ends with a quiz and references real lessons', () {
      final lessonIds = catalog.lessons.map((l) => l.id).toSet();
      for (final c in catalog.courses) {
        expect(c.lessonIds.every(lessonIds.contains), isTrue);
        final quiz = catalog.lessons.firstWhere(
          (l) => l.id == c.lessonIds.last,
        );
        expect(quiz.isQuiz, isTrue);
        expect(quiz.questions, isNotEmpty);
      }
    });
  });

  group('SearchCourses.apply', () {
    final courses = DummyData.catalog().courses;

    test('filters by text and category', () {
      final flutter = SearchCourses.apply(
        courses,
        const CourseQuery(search: 'flutter'),
      );
      expect(flutter.map((c) => c.id), contains('mobile-app-dev-flutter'));

      final mob = SearchCourses.apply(
        courses,
        const CourseQuery(categoryId: 'mobile_dev'),
      );
      expect(mob.every((c) => c.categoryId == 'mobile_dev'), isTrue);
    });

    test('filters by difficulty and sorts by rating', () {
      final result = SearchCourses.apply(
        courses,
        const CourseQuery(
          difficulty: Difficulty.beginner,
          sort: CourseSort.rating,
        ),
      );
      expect(result.every((c) => c.difficulty == Difficulty.beginner), isTrue);
      for (var i = 1; i < result.length; i++) {
        expect(result[i - 1].rating >= result[i].rating, isTrue);
      }
    });
  });

  group('CourseProgress', () {
    CourseProgress progress(List<String> done, {int total = 4}) =>
        CourseProgress(
          id: 'u__c',
          userId: 'u',
          courseId: 'c',
          totalLessons: total,
          enrolledAt: DateTime(2026),
          lastAccessedAt: DateTime(2026),
          completedLessonIds: done,
        );

    test('status and percentage', () {
      expect(progress([]).status, ProgressStatus.notStarted);
      expect(progress(['a']).status, ProgressStatus.inProgress);
      expect(progress(['a']).percent, 25);
      expect(progress(['a', 'b', 'c', 'd']).status, ProgressStatus.completed);
    });

    test('next lesson is the first unfinished one', () {
      final course = DummyData.catalog().courses.first;
      final ids = course.lessonIds;
      final p = progress([ids[0], ids[1]], total: ids.length);
      expect(EnrolledCourse.nextLessonIdFor(course, p), ids[2]);
      expect(EnrolledCourse.nextLessonIdFor(course, null), ids.first);
    });
  });

  test('credential ids follow PR-XX-YYYY-NNNN', () {
    final id = CompleteLesson.credentialIdFor(
      'Flutter App Development',
      DateTime(2026, 9, 18),
    );
    expect(RegExp(r'^PR-FA-2026-\d{4}$').hasMatch(id), isTrue);
  });
}
