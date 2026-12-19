import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:proshikhon/core/theme/app_theme.dart';
import 'package:proshikhon/domain/entities/app_settings.dart';
import 'package:proshikhon/domain/entities/user.dart';
import 'package:proshikhon/presentation/controllers/auth_controller.dart';
import 'package:proshikhon/presentation/controllers/notifications_controller.dart';
import 'package:proshikhon/presentation/controllers/settings_controller.dart';
import 'package:proshikhon/presentation/screens/settings/settings_screen.dart';

import 'helpers/fonts.dart';

class _FakeSettings extends SettingsController {
  @override
  AppSettings build() => const AppSettings();
}

void main() {
  setUpAll(loadRoboto);

  final user = AppUser(
    id: 'u',
    fullName: 'Niloy Debnath',
    email: 'niloy@example.com',
    phone: '01700000000',
    passwordHash: 'x',
    createdAt: DateTime(2026),
    organizationId: 'org',
  );

  for (final width in [320.0, 360.0, 393.0, 412.0]) {
    testWidgets('Settings fits on a $width-wide phone', (tester) async {
      tester.view
        ..physicalSize = Size(width, 2600)
        ..devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            settingsControllerProvider.overrideWith(_FakeSettings.new),
            currentUserProvider.overrideWithValue(user),
            unreadNotificationCountProvider.overrideWithValue(0),
          ],
          child: MaterialApp(
            theme: AppTheme.light,
            home: const SettingsScreen(),
          ),
        ),
      );
      await tester.pumpAndSettle();
      for (final label in [
        'Settings',
        'Change Password',
        'Linked Organization',
        'Language',
        'Push Notifications',
        'Download over Wi-Fi only',
        'Auto-delete watched offline content',
        'Dark Mode',
        'Accessibility',
        'Privacy Settings',
        'Device Sessions',
        'App Permissions',
        'Help Center',
        'Contact Support',
        'FAQ',
        'About Proshikhon',
        'Log Out',
        'Keep learning, keep growing.',
      ]) {
        expect(find.text(label), findsWidgets, reason: label);
      }
      expect(find.byTooltip('Edit profile'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });
  }
}
