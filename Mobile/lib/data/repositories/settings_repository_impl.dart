import '../../core/errors/error_handler.dart';
import '../../domain/entities/app_settings.dart';
import '../../domain/repositories/settings_repository.dart';
import '../datasources/local/hive_database.dart';
import '../datasources/local/preferences_data_source.dart';
import '../datasources/local/settings_local_data_source.dart';
import '../models/app_settings_model.dart';
import '../sync/record_codecs.dart';
import '../sync/sync_engine.dart';

class SettingsRepositoryImpl implements SettingsRepository {
  SettingsRepositoryImpl({
    required this._prefs,
    required this._local,
    required this._db,
    required this._sync,
  });

  final PreferencesDataSource _prefs;
  final SettingsLocalDataSource _local;
  final HiveDatabase _db;
  final SyncEngine _sync;

  @override
  AppSettings getSettings() {
    return AppSettings(
      theme: AppThemePreference.values.firstWhere(
        (t) => t.name == _prefs.themeMode,
        orElse: () => AppThemePreference.system,
      ),
      language: AppLanguage.values.firstWhere(
        (l) => l.code == _prefs.language,
        orElse: () => AppLanguage.english,
      ),
      notificationsEnabled: _prefs.notificationsEnabled,
      rememberLogin: _prefs.rememberLogin,
      learningPreferences: _local.get(),
    );
  }

  @override
  Future<void> setTheme(AppThemePreference theme) async {
    await _prefs.setThemeMode(theme.name);
    await _send();
  }

  @override
  Future<void> setLanguage(AppLanguage language) async {
    await _prefs.setLanguage(language.code);
    await _send();
  }

  @override
  Future<void> setNotificationsEnabled(bool enabled) async {
    await _prefs.setNotificationsEnabled(enabled);
    await _send();
  }

  @override
  Future<void> setRememberLogin(bool remember) =>
      _prefs.setRememberLogin(remember);

  @override
  Future<void> saveLearningPreferences(LearningPreferences preferences) =>
      guardStorage(() async {
        await _local.save(AppSettingsModel.fromEntity(preferences));
        await _send();
      });

  /// Theme, language and the learning preferences follow the person to every phone they sign in on.
  Future<void> _send() async {
    if (!_sync.isActive) return;
    await _sync.put(Collections.settings, 'app', Codec.settings(getSettings()));
  }

  @override
  bool isOnboardingCompleted() => _prefs.onboardingCompleted;

  @override
  Future<void> completeOnboarding() async {
    await _prefs.setOnboardingCompleted(true);
    await _prefs.setFirstLaunchDone();
  }

  @override
  bool isFirstLaunch() => _prefs.isFirstLaunch;

  @override
  Future<void> initializeLocalData() async {
    // nothing is made up on the phone: courses, progress and the rest are loaded from the server
  }

  @override
  Future<void> clearLocalData() => guardStorage(() async {
    // only the copy on this phone: everything stays in PostgreSQL and loads again at the next sign-in
    await _db.clearAll();
    await _prefs.clear();
    await _prefs.setOnboardingCompleted(true);
    await _prefs.setFirstLaunchDone();
  });
}
