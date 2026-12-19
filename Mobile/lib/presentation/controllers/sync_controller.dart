import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../providers/learning_providers.dart';
import '../providers/repository_providers.dart';
import 'auth_controller.dart';
import 'bookmark_controller.dart';
import 'notifications_controller.dart';
import 'offline_controller.dart';
import 'settings_controller.dart';

/// Keeps the screens in step with the server: whenever data loaded from PostgreSQL changes the phone's copy
/// (a new phone, or something done on another device), the screens that show it are asked to read it again.
final syncWiringProvider = Provider<void>((ref) {
  final engine = ref.watch(syncEngineProvider);
  engine.onChanged = () {
    ref
      ..invalidate(bookmarkControllerProvider)
      ..invalidate(bookmarkedCoursesProvider)
      ..invalidate(notificationsControllerProvider)
      ..invalidate(certificatesProvider)
      ..invalidate(learningSummaryProvider)
      ..invalidate(dashboardProvider)
      ..invalidate(learningActivityProvider)
      ..invalidate(courseProgressProvider)
      ..invalidate(offlineControllerProvider)
      ..invalidate(settingsControllerProvider);
    unawaited(ref.read(authControllerProvider.notifier).refreshFromStorage());
  };
  ref.onDispose(() => engine.onChanged = null);
});

/// Sends what is waiting and loads what changed. Called when the app comes back to the front.
Future<void> syncNow(WidgetRef ref) async {
  final engine = ref.read(syncEngineProvider);
  if (!engine.isActive) return;
  try {
    // name, location and bio are the account's own, not one of the synced records
    await ref.read(authRepositoryProvider).refreshProfile();
    await ref.read(authControllerProvider.notifier).refreshFromStorage();
    await engine.sync();
  } on Object {
    // offline: the next try will do
  }
}
