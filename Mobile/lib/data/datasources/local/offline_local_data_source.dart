import '../../../core/errors/exceptions.dart';
import '../../models/offline_download_model.dart';
import 'hive_database.dart';

class OfflineLocalDataSource {
  OfflineLocalDataSource(this._db);

  final HiveDatabase _db;

  List<OfflineDownloadModel> forUser(String userId) =>
      _db.offline.values.where((d) => d.userId == userId).toList();

  OfflineDownloadModel? get(String id) => _db.offline.get(id);

  Future<void> save(OfflineDownloadModel download) async {
    try {
      await _db.offline.put(download.id, download);
    } catch (e) {
      throw LocalStorageException('Could not save the download.', e);
    }
  }

  Future<void> putAll(List<OfflineDownloadModel> downloads) async {
    try {
      await _db.offline.putAll({for (final d in downloads) d.id: d});
    } catch (e) {
      throw LocalStorageException('Could not save downloads.', e);
    }
  }

  Future<void> delete(String id) async {
    try {
      await _db.offline.delete(id);
    } catch (e) {
      throw LocalStorageException('Could not remove the download.', e);
    }
  }
}
