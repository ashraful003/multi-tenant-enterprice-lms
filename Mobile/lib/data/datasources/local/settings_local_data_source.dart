import '../../../core/errors/exceptions.dart';
import '../../models/app_settings_model.dart';
import 'hive_database.dart';

class SettingsLocalDataSource {
  SettingsLocalDataSource(this._db);

  final HiveDatabase _db;
  static const String _key = 'learning_preferences';

  AppSettingsModel get() => _db.settings.get(_key) ?? const AppSettingsModel();

  Future<void> save(AppSettingsModel settings) async {
    try {
      await _db.settings.put(_key, settings);
    } catch (e) {
      throw LocalStorageException('Could not save your settings.', e);
    }
  }
}
