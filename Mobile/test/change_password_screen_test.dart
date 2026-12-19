import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:proshikhon/core/theme/app_theme.dart';
import 'package:proshikhon/core/utils/validators.dart';
import 'package:proshikhon/domain/entities/app_settings.dart';
import 'package:proshikhon/presentation/controllers/auth_controller.dart';
import 'package:proshikhon/presentation/controllers/notifications_controller.dart';
import 'package:proshikhon/presentation/controllers/settings_controller.dart';
import 'package:proshikhon/presentation/screens/profile/change_password_screen.dart';

import 'helpers/fonts.dart';

class _FakeSettings extends SettingsController {
  @override
  AppSettings build() => const AppSettings();
}

void main() {
  setUpAll(loadRoboto);

  test('new password needs length, uppercase, number and special char', () {
    expect(Validators.newPassword('Password1'), isNotNull);
    expect(Validators.newPassword('password1!'), isNotNull);
    expect(Validators.newPassword('Password!'), isNotNull);
    expect(Validators.newPassword('Pa1!'), isNotNull);
    expect(Validators.newPassword('Password1!'), isNull);
  });

  for (final width in [320.0, 360.0, 393.0, 412.0]) {
    testWidgets('Change Password fits on a $width-wide phone', (tester) async {
      tester.view
        ..physicalSize = Size(width, 2000)
        ..devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            settingsControllerProvider.overrideWith(_FakeSettings.new),
            currentUserProvider.overrideWithValue(null),
            unreadNotificationCountProvider.overrideWithValue(0),
          ],
          child: MaterialApp(
            theme: AppTheme.light,
            home: const ChangePasswordScreen(),
          ),
        ),
      );
      await tester.pumpAndSettle();
      await tester.enterText(find.byType(TextField).at(1), 'Password1');
      await tester.pumpAndSettle();
      for (final label in [
        'Change Password',
        'Your Security Matters',
        'New Password',
        'Password Requirements',
        'Keep me logged in',
        'Cancel',
        'Update Password',
        'Tip: Use a strong and unique password.',
      ]) {
        expect(find.text(label), findsWidgets, reason: label);
      }
      expect(find.byIcon(Icons.check_circle_rounded), findsNWidgets(3));
      expect(tester.takeException(), isNull);
    });
  }
}
