import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:proshikhon/core/theme/app_theme.dart';
import 'package:proshikhon/core/widgets/app_button.dart';
import 'package:proshikhon/core/widgets/state_views.dart';

void main() {
  Widget wrap(Widget child) => MaterialApp(
    theme: AppTheme.light,
    home: Scaffold(body: child),
  );

  testWidgets('AppButton shows its label and reacts to taps', (tester) async {
    var taps = 0;
    await tester.pumpWidget(
      wrap(AppButton(label: 'Sign In', onPressed: () => taps++)),
    );
    expect(find.text('Sign In'), findsOneWidget);
    await tester.tap(find.text('Sign In'));
    expect(taps, 1);
  });

  testWidgets('AppButton shows a spinner while loading', (tester) async {
    await tester.pumpWidget(
      wrap(AppButton(label: 'Save', isLoading: true, onPressed: () {})),
    );
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
    expect(find.text('Save'), findsNothing);
  });

  testWidgets('EmptyView renders its action', (tester) async {
    var pressed = false;
    await tester.pumpWidget(
      wrap(
        EmptyView(
          title: 'No courses found',
          message: 'Try another search',
          actionLabel: 'Clear filters',
          onAction: () => pressed = true,
        ),
      ),
    );
    expect(find.text('No courses found'), findsOneWidget);
    await tester.tap(find.text('Clear filters'));
    expect(pressed, isTrue);
  });
}
