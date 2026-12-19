import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/constants/app_strings.dart';
import '../../domain/entities/app_settings.dart';
import '../../domain/usecases/settings_usecases.dart';
import '../providers/course_providers.dart';
import '../providers/learning_providers.dart';
import '../providers/usecase_providers.dart';
import 'auth_controller.dart';
import 'bookmark_controller.dart';
import 'notifications_controller.dart';

class SettingsController extends Notifier<AppSettings> {
  @override
  AppSettings build() => ref.read(getSettingsProvider)();

  UpdateSettings get _update => ref.read(updateSettingsProvider);

  Future<void> setTheme(AppThemePreference theme) async {
    state = state.copyWith(theme: theme);
    await _update.theme(theme);
  }

  Future<void> setLanguage(AppLanguage language) async {
    state = state.copyWith(language: language);
    await _update.language(language);
  }

  Future<void> setNotificationsEnabled(bool enabled) async {
    state = state.copyWith(notificationsEnabled: enabled);
    await _update.notifications(enabled);
  }

  Future<void> setRememberLogin(bool remember) async {
    state = state.copyWith(rememberLogin: remember);
    await _update.rememberLogin(remember);
  }

  Future<void> updateLearningPreferences(LearningPreferences prefs) async {
    state = state.copyWith(learningPreferences: prefs);
    await _update.learning(prefs);
  }

  Future<void> clearAllLocalData() async {
    // sign out first: it sends what is still waiting to the server, then the phone's copy is wiped
    await ref.read(authControllerProvider.notifier).logout();
    await ref.read(clearLocalDataProvider)();
    state = ref.read(getSettingsProvider)();
    ref
      ..invalidate(coursesProvider)
      ..invalidate(categoriesProvider)
      ..invalidate(learningSummaryProvider)
      ..invalidate(bookmarkControllerProvider)
      ..invalidate(notificationsControllerProvider)
      ..invalidate(certificatesProvider);
  }
}

final settingsControllerProvider =
    NotifierProvider<SettingsController, AppSettings>(SettingsController.new);

final themeModeProvider = Provider<ThemeMode>((ref) {
  final pref = ref.watch(settingsControllerProvider.select((s) => s.theme));
  return switch (pref) {
    AppThemePreference.light => ThemeMode.light,
    AppThemePreference.dark => ThemeMode.dark,
    AppThemePreference.system => ThemeMode.system,
  };
});

final stringsProvider = Provider<AppStrings>((ref) {
  final lang = ref.watch(settingsControllerProvider.select((s) => s.language));
  return AppStrings.of(lang.code);
});
