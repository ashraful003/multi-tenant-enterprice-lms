import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:proshikhon/core/routes/app_routes.dart';
import 'package:proshikhon/core/theme/app_theme.dart';
import 'package:proshikhon/domain/entities/app_settings.dart';
import 'package:proshikhon/domain/entities/learning_summary.dart';
import 'package:proshikhon/domain/entities/user.dart';
import 'package:proshikhon/presentation/controllers/auth_controller.dart';
import 'package:proshikhon/presentation/controllers/settings_controller.dart';
import 'package:proshikhon/presentation/providers/learning_providers.dart';
import 'package:proshikhon/presentation/screens/profile/profile_screen.dart';
import 'package:proshikhon/presentation/widgets/app_header.dart';

import 'helpers/fonts.dart';

class _FakeSettings extends SettingsController {
  @override
  AppSettings build() => const AppSettings(theme: AppThemePreference.light);
}

void main() {
  setUpAll(loadRoboto);

  final user = AppUser(
    id: 'u',
    fullName: 'Md Ashraful Alam',
    email: 'ashraful@gmail.com',
    phone: '01521209856',
    passwordHash: 'x',
    createdAt: DateTime(2026, 9, 24),
    organization: 'Northern Group',
    location: 'Dhaka, Bangladesh',
    organizationId: 'org',
  );

  for (final width in [320.0, 360.0, 393.0, 412.0]) {
    testWidgets('Profile fits on a $width-wide phone', (tester) async {
      tester.view
        ..physicalSize = Size(width, 2000)
        ..devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            settingsControllerProvider.overrideWith(_FakeSettings.new),
            currentUserProvider.overrideWithValue(user),
            learningSummaryProvider.overrideWith(
              (_) async => LearningSummary.empty,
            ),
          ],
          child: MaterialApp(
            theme: AppTheme.light,
            home: const ProfileScreen(),
          ),
        ),
      );
      await tester.pumpAndSettle();
      for (final label in [
        'Profile',
        'Md Ashraful Alam',
        'Learner  •  Northern Group',
        'Completed',
        'In Progress',
        'Certificates',
        'Personal Information',
        'Member since',
        'Account',
        'Change Password',
        'My Certificates',
        'Notifications',
        'Preferences',
        'Language',
        'Theme',
        'Light',
        'Log Out',
      ]) {
        expect(find.text(label), findsWidgets, reason: label);
      }
      expect(tester.takeException(), isNull);
    });
  }

  Widget app(GoRouter router) => MaterialApp.router(routerConfig: router);
  GoRouter router(String initial) => GoRouter(
    initialLocation: initial,
    routes: [
      GoRoute(
        path: AppRoutes.home,
        builder: (_, _) => const Scaffold(body: Text('HOME')),
      ),
      GoRoute(
        path: '/page',
        builder: (_, _) => const Scaffold(appBar: SimpleAppBar(title: 'Page')),
      ),
    ],
  );

  testWidgets('Back pops to the previous page', (tester) async {
    final r = router(AppRoutes.home);
    await tester.pumpWidget(app(r));
    r.push('/page');
    await tester.pumpAndSettle();
    await tester.tap(find.byTooltip('Back'));
    await tester.pumpAndSettle();
    expect(find.text('HOME'), findsOneWidget);
  });

  testWidgets('Back still works when nothing is underneath', (tester) async {
    await tester.pumpWidget(app(router('/page')));
    await tester.pumpAndSettle();
    expect(find.byTooltip('Back'), findsOneWidget);
    await tester.tap(find.byTooltip('Back'));
    await tester.pumpAndSettle();
    expect(find.text('HOME'), findsOneWidget);
  });
}
