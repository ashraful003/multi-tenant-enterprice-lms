import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:proshikhon/core/theme/app_theme.dart';
import 'fixtures/dummy_data.dart';
import 'package:proshikhon/domain/entities/certificate.dart';
import 'package:proshikhon/domain/entities/course_progress.dart';
import 'package:proshikhon/domain/entities/learning_activity.dart';
import 'package:proshikhon/domain/entities/learning_summary.dart';
import 'package:proshikhon/presentation/controllers/auth_controller.dart';
import 'package:proshikhon/presentation/controllers/notifications_controller.dart';
import 'package:proshikhon/presentation/providers/learning_providers.dart';
import 'package:proshikhon/presentation/screens/progress/progress_screen.dart';

import 'helpers/fonts.dart';

void main() {
  setUpAll(loadRoboto);

  final courses = DummyData.catalog().courses;
  final now = DateTime.now();
  final summary = LearningSummary(
    certificatesCount: 0,
    enrolled: [
      for (final (i, c) in courses.take(4).indexed)
        EnrolledCourse(
          course: c,
          progress: CourseProgress(
            id: 'p$i',
            userId: 'u',
            courseId: c.id,
            totalLessons: 4,
            completedLessonIds: [for (var l = 0; l < i + 1; l++) 'l$l'],
            enrolledAt: now,
            lastAccessedAt: now,
            learningSeconds: 45000,
          ),
        ),
    ],
  );
  final today = LearningActivity.dayOf(now);
  final activity = LearningActivity({
    for (var d = 0; d < 7; d++)
      DateTime(today.year, today.month, today.day - d): (20 + d * 10) * 60,
  });

  for (final width in [320.0, 360.0, 393.0, 412.0]) {
    testWidgets('Progress cards fit on a $width-wide phone', (tester) async {
      tester.view
        ..physicalSize = Size(width, 2400)
        ..devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            learningSummaryProvider.overrideWith((_) async => summary),
            learningActivityProvider.overrideWith((_) async => activity),
            certificatesProvider.overrideWith((_) async => <Certificate>[]),
            currentUserProvider.overrideWithValue(null),
            unreadNotificationCountProvider.overrideWithValue(0),
          ],
          child: MaterialApp(
            theme: AppTheme.light,
            home: const ProgressScreen(),
          ),
        ),
      );
      await tester.pumpAndSettle();
      for (final label in [
        'Completed Courses',
        'In Progress Courses',
        'Certificates Earned',
        'Total Learning Time',
        'Weekly Learning Activity',
        'Total this week',
      ]) {
        expect(find.text(label), findsOneWidget, reason: label);
      }
      expect(tester.takeException(), isNull);
    });
  }
}
