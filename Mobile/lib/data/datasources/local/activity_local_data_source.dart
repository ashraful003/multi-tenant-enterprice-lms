import '../../../core/errors/exceptions.dart';
import 'hive_database.dart';

class ActivityLocalDataSource {
  ActivityLocalDataSource(this._db);

  final HiveDatabase _db;

  static String _key(String userId, DateTime day) =>
      '$userId|${day.year.toString().padLeft(4, '0')}-'
      '${day.month.toString().padLeft(2, '0')}-'
      '${day.day.toString().padLeft(2, '0')}';

  Map<DateTime, int> forUser(String userId) {
    final prefix = '$userId|';
    final result = <DateTime, int>{};
    for (final key in _db.activity.keys.cast<String>()) {
      if (!key.startsWith(prefix)) continue;
      final day = DateTime.tryParse(key.substring(prefix.length));
      final seconds = _db.activity.get(key);
      if (day != null && seconds != null) result[day] = seconds;
    }
    return result;
  }

  int secondsOn(String userId, DateTime day) =>
      _db.activity.get(_key(userId, day)) ?? 0;

  Future<void> add(String userId, DateTime day, int seconds) async {
    final key = _key(userId, day);
    try {
      await _db.activity.put(key, (_db.activity.get(key) ?? 0) + seconds);
    } catch (e) {
      throw LocalStorageException('Could not save learning time.', e);
    }
  }

  Future<void> putAll(String userId, Map<DateTime, int> days) => _db.activity
      .putAll({for (final e in days.entries) _key(userId, e.key): e.value});
}
