import '../entities/app_settings.dart';
import '../repositories/settings_repository.dart';

class GetSettings {
  const GetSettings(this._repo);
  final SettingsRepository _repo;

  AppSettings call() => _repo.getSettings();
}

class UpdateSettings {
  const UpdateSettings(this._repo);
  final SettingsRepository _repo;

  Future<void> theme(AppThemePreference value) => _repo.setTheme(value);
  Future<void> language(AppLanguage value) => _repo.setLanguage(value);
  Future<void> notifications(bool value) =>
      _repo.setNotificationsEnabled(value);
  Future<void> rememberLogin(bool value) => _repo.setRememberLogin(value);
  Future<void> learning(LearningPreferences value) =>
      _repo.saveLearningPreferences(value);
}

class CheckOnboardingStatus {
  const CheckOnboardingStatus(this._repo);
  final SettingsRepository _repo;

  bool call() => _repo.isOnboardingCompleted();
}

class CompleteOnboarding {
  const CompleteOnboarding(this._repo);
  final SettingsRepository _repo;

  Future<void> call() => _repo.completeOnboarding();
}

class InitializeLocalData {
  const InitializeLocalData(this._repo);
  final SettingsRepository _repo;

  Future<void> call() => _repo.initializeLocalData();
}

class ClearLocalData {
  const ClearLocalData(this._repo);
  final SettingsRepository _repo;

  Future<void> call() => _repo.clearLocalData();
}
