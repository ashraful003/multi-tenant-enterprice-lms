import '../datasources/local/hive_database.dart';
import 'sync_engine.dart';

/// Keeps the sync outbox and "loaded up to here" marks in the phone's database, so they survive a restart.
class HiveSyncStore implements SyncStore {
  HiveSyncStore(this._db);

  final HiveDatabase _db;

  @override
  String? read(String key) => _db.meta.get(key) as String?;

  @override
  Future<void> write(String key, String? value) =>
      value == null ? _db.meta.delete(key) : _db.meta.put(key, value);
}
