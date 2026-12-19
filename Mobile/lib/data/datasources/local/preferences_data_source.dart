import 'package:shared_preferences/shared_preferences.dart';

import '../../../core/constants/app_constants.dart';

class PreferencesDataSource {
  PreferencesDataSource(this._prefs);

  final SharedPreferences _prefs;

  bool get isFirstLaunch => _prefs.getBool(PrefKeys.firstLaunch) ?? true;
  Future<void> setFirstLaunchDone() =>
      _prefs.setBool(PrefKeys.firstLaunch, false);

  bool get onboardingCompleted =>
      _prefs.getBool(PrefKeys.onboardingCompleted) ?? false;
  Future<void> setOnboardingCompleted(bool value) =>
      _prefs.setBool(PrefKeys.onboardingCompleted, value);

  bool get isLoggedIn => _prefs.getBool(PrefKeys.isLoggedIn) ?? false;
  String? get currentUserId => _prefs.getString(PrefKeys.currentUserId);

  Future<void> saveSession(String userId) async {
    await _prefs.setBool(PrefKeys.isLoggedIn, true);
    await _prefs.setString(PrefKeys.currentUserId, userId);
  }

  Future<void> clearSession() async {
    await _prefs.setBool(PrefKeys.isLoggedIn, false);
    await _prefs.remove(PrefKeys.currentUserId);
  }

  bool get rememberLogin => _prefs.getBool(PrefKeys.rememberLogin) ?? true;
  Future<void> setRememberLogin(bool value) =>
      _prefs.setBool(PrefKeys.rememberLogin, value);

  String? get lastLoginIdentifier =>
      _prefs.getString(PrefKeys.lastLoginIdentifier);
  Future<void> setLastLoginIdentifier(String? value) => value == null
      ? _prefs.remove(PrefKeys.lastLoginIdentifier)
      : _prefs.setString(PrefKeys.lastLoginIdentifier, value);

  String? get language => _prefs.getString(PrefKeys.selectedLanguage);
  Future<void> setLanguage(String code) =>
      _prefs.setString(PrefKeys.selectedLanguage, code);

  String? get themeMode => _prefs.getString(PrefKeys.themeMode);
  Future<void> setThemeMode(String value) =>
      _prefs.setString(PrefKeys.themeMode, value);

  bool get notificationsEnabled =>
      _prefs.getBool(PrefKeys.notificationsEnabled) ?? true;
  Future<void> setNotificationsEnabled(bool value) =>
      _prefs.setBool(PrefKeys.notificationsEnabled, value);

  String? get selectedRole => _prefs.getString(PrefKeys.selectedRole);
  Future<void> setSelectedRole(String role) =>
      _prefs.setString(PrefKeys.selectedRole, role);

  Future<void> clear() => _prefs.clear();
}
