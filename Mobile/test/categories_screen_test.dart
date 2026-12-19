import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:proshikhon/core/theme/app_theme.dart';
import 'fixtures/dummy_data.dart';
import 'package:proshikhon/domain/entities/category.dart';
import 'package:proshikhon/presentation/providers/course_providers.dart';
import 'package:proshikhon/presentation/screens/categories/categories_screen.dart';

import 'helpers/fonts.dart';

void main() {
  setUpAll(loadRoboto);
  final List<Category> categories = DummyData.categories;

  for (final width in [320.0, 360.0, 393.0, 412.0]) {
    testWidgets('Categories fit on a $width-wide phone', (tester) async {
      tester.view
        ..physicalSize = Size(width, 1600)
        ..devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            categoriesProvider.overrideWith((_) async => categories),
            categoryCourseCountProvider.overrideWith(
              (_) async => {for (final c in categories) c.id: 2},
            ),
          ],
          child: MaterialApp(
            theme: AppTheme.light,
            home: const CategoriesScreen(),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Categories'), findsOneWidget);
      expect(find.text('Browse by Category'), findsOneWidget);
      expect(find.text('Mobile App Development'), findsOneWidget);
      expect(find.text('2 courses'), findsWidgets);
      expect(tester.takeException(), isNull);
    });
  }
}
