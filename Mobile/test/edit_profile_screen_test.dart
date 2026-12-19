import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:proshikhon/core/theme/app_theme.dart';
import 'package:proshikhon/domain/entities/app_settings.dart';
import 'package:proshikhon/domain/entities/user.dart';
import 'package:proshikhon/presentation/controllers/auth_controller.dart';
import 'package:proshikhon/presentation/controllers/notifications_controller.dart';
import 'package:proshikhon/presentation/controllers/settings_controller.dart';
import 'package:proshikhon/presentation/screens/profile/edit_profile_screen.dart';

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
    email: 'niloy.debnath@proshikhon.com',
    phone: '+8801712345678',
    passwordHash: 'x',
    createdAt: DateTime(2026),
    employeeId: 'EMP-2024-0567',
    department: 'Learning & Development',
    jobTitle: 'Learner',
    organizationId: 'org',
  );

  test('copyWith keeps, replaces and removes the photo', () {
    final withPhoto = user.copyWith(photo: Uint8List.fromList([1, 2, 3]));
    expect(withPhoto.photo, isNotNull);
    expect(withPhoto.copyWith(fullName: 'N').photo, isNotNull);
    expect(withPhoto.copyWith(removePhoto: true).photo, isNull);
  });

  for (final width in [320.0, 360.0, 393.0, 412.0]) {
    testWidgets('Edit Profile fits on a $width-wide phone', (tester) async {
      tester.view
        ..physicalSize = Size(width, 2400)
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
            home: const EditProfileScreen(),
          ),
        ),
      );
      await tester.pumpAndSettle();
      for (final label in [
        'Edit Profile',
        'Profile Photo',
        'Change Photo',
        'Remove',
        'Personal & Professional Information',
        'Employee ID',
        'EMP-2024-0567',
        'Learning Preferences',
        'Preferred Language',
        'Email Notifications',
        'Learning Progress Updates',
        'Product Updates',
        'Course Recommendations',
        'Cancel',
        'Save Changes',
      ]) {
        expect(find.text(label), findsWidgets, reason: label);
      }
      expect(tester.takeException(), isNull);
    });
  }
}
