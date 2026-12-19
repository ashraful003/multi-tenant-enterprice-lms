import 'package:flutter_test/flutter_test.dart';
import 'fixtures/dummy_data.dart';
import 'package:proshikhon/domain/entities/certificate.dart';
import 'package:proshikhon/domain/entities/course_progress.dart';
import 'package:proshikhon/domain/entities/learning_activity.dart';
import 'package:proshikhon/domain/entities/learning_summary.dart';
import 'package:proshikhon/domain/entities/period_stats.dart';

void main() {
  final now = DateTime(2026, 9, 24, 12);
  final courses = DummyData.catalog().courses;

  EnrolledCourse enrolled(
    int i, {
    required int done,
    required DateTime accessed,
    DateTime? completedAt,
    int seconds = 0,
  }) => EnrolledCourse(
    course: courses[i],
    progress: CourseProgress(
      id: 'p$i',
      userId: 'u',
      courseId: courses[i].id,
      totalLessons: 4,
      completedLessonIds: [for (var l = 0; l < done; l++) 'l$l'],
      enrolledAt: accessed,
      lastAccessedAt: accessed,
      completedAt: completedAt,
      learningSeconds: seconds,
    ),
  );

  final summary = LearningSummary(
    certificatesCount: 2,
    enrolled: [
      enrolled(0, done: 4, accessed: DateTime(2026, 9, 22)),
      enrolled(
        1,
        done: 4,
        accessed: DateTime(2026, 9, 5),
        completedAt: DateTime(2026, 9, 5),
      ),
      enrolled(2, done: 1, accessed: DateTime(2026, 9, 23)),
      enrolled(3, done: 2, accessed: DateTime(2026, 8, 10), seconds: 7200),
    ],
  );
  final certs = [
    for (final (i, d) in [DateTime(2026, 9, 22), DateTime(2026, 8, 1)].indexed)
      Certificate(
        id: 'c$i',
        userId: 'u',
        courseId: courses[i].id,
        courseTitle: courses[i].title,
        courseSubtitle: '',
        recipientName: 'A',
        instructor: 'I',
        credentialId: 'PR-$i',
        issuedAt: d,
        durationMinutes: 60,
      ),
  ];
  final activity = LearningActivity({
    DateTime(2026, 9, 23): 1800,
    DateTime(2026, 9, 10): 3600,
    DateTime(2026, 8, 10): 600,
  });

  PeriodStats stats(StatsPeriod p) => PeriodStats.compute(
    period: p,
    summary: summary,
    certificates: certs,
    activity: activity,
    now: now,
  );

  test('This Week counts only this week', () {
    final s = stats(StatsPeriod.week);
    expect(s.completedCourses, 1);
    expect(s.inProgressCourses, 1);
    expect(s.certificates, 1);
    expect(s.learningSeconds, 1800);
    expect(s.fraction, 5 / 8);
  });

  test('This Month widens the window', () {
    final s = stats(StatsPeriod.month);
    expect(s.completedCourses, 2);
    expect(s.inProgressCourses, 1);
    expect(s.certificates, 1);
    expect(s.learningSeconds, 5400);
    expect(s.fraction, 9 / 12);
  });

  test('All Time covers everything and never shows less time', () {
    final s = stats(StatsPeriod.all);
    expect(s.completedCourses, 2);
    expect(s.inProgressCourses, 2);
    expect(s.certificates, 2);
    expect(s.learningSeconds, 7200);
    expect(s.fraction, summary.overallFraction);
  });
}
