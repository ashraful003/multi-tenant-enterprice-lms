import '../entities/app_settings.dart';

abstract class SettingsRepository {
  AppSettings getSettings();
  Future<void> setTheme(AppThemePreference theme);
  Future<void> setLanguage(AppLanguage language);
  Future<void> setNotificationsEnabled(bool enabled);
  Future<void> setRememberLogin(bool remember);
  Future<void> saveLearningPreferences(LearningPreferences preferences);

  bool isOnboardingCompleted();
  Future<void> completeOnboarding();
  bool isFirstLaunch();

  Future<void> initializeLocalData();

  Future<void> clearLocalData();
}
