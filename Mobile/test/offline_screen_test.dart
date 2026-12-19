import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:proshikhon/core/theme/app_theme.dart';
import 'fixtures/dummy_data.dart';
import 'package:proshikhon/domain/entities/offline_download.dart';
import 'package:proshikhon/presentation/controllers/auth_controller.dart';
import 'package:proshikhon/presentation/controllers/notifications_controller.dart';
import 'package:proshikhon/presentation/controllers/offline_controller.dart';
import 'package:proshikhon/presentation/providers/course_providers.dart';
import 'package:proshikhon/presentation/screens/offline/offline_learning_screen.dart';

import 'helpers/fonts.dart';

final _catalog = DummyData.catalog();
final _courses = _catalog.courses.take(5).toList();

class _FakeOffline extends OfflineController {
  @override
  Future<List<OfflineDownload>> build() async => [
    for (final (i, c) in _courses.skip(3).indexed)
      OfflineDownload(
        id: 'u_${c.id}',
        userId: 'u',
        courseId: c.id,
        sizeMb: 320,
        startedAt: DateTime(2026),
        progress: 0.72 - i * 0.34,
        paused: i == 1,
      ),
    for (final c in _courses.take(3))
      OfflineDownload(
        id: 'u_${c.id}',
        userId: 'u',
        courseId: c.id,
        sizeMb: 450,
        startedAt: DateTime(2026),
        progress: 1,
        completedAt: DateTime(2026),
        lastOpenedAt: DateTime.now().subtract(const Duration(days: 2)),
      ),
  ];
}

void main() {
  setUpAll(loadRoboto);

  for (final width in [320.0, 360.0, 393.0, 412.0]) {
    testWidgets('Download rows fit on a $width-wide phone', (tester) async {
      tester.view
        ..physicalSize = Size(width, 900)
        ..devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            offlineControllerProvider.overrideWith(_FakeOffline.new),
            coursesProvider.overrideWith((_) async => _courses),
            courseLessonsProvider.overrideWith(
              (_, id) async => [
                for (final l in _catalog.lessons)
                  if (l.courseId == id) l,
              ],
            ),
            currentUserProvider.overrideWithValue(null),
            unreadNotificationCountProvider.overrideWithValue(0),
          ],
          child: MaterialApp(
            theme: AppTheme.light,
            home: const OfflineLearningScreen(),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('72%'), findsOneWidget);
      expect(find.text('38%'), findsOneWidget);
      expect(tester.takeException(), isNull);
      await tester.scrollUntilVisible(
        find.text('Open Offline').last,
        200,
        scrollable: find.byType(Scrollable).first,
      );
      expect(find.text('Open Offline'), findsWidgets);
      expect(tester.takeException(), isNull);
    });
  }
}
