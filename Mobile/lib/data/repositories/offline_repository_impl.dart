import '../../core/errors/error_handler.dart';
import '../../domain/entities/offline_download.dart';
import '../../domain/repositories/offline_repository.dart';
import '../datasources/local/offline_local_data_source.dart';
import '../models/offline_download_model.dart';
import '../sync/record_codecs.dart';
import '../sync/sync_engine.dart';

class OfflineRepositoryImpl implements OfflineRepository {
  OfflineRepositoryImpl(this._local, this._sync);

  final OfflineLocalDataSource _local;
  final SyncEngine _sync;

  @override
  Future<List<OfflineDownload>> getDownloads(String userId) =>
      guardStorage(() async => _local.forUser(userId));

  @override
  Future<void> saveDownload(OfflineDownload download) => guardStorage(() async {
    await _local.save(OfflineDownloadModel.fromEntity(download));
    await _send(download);
  });

  Future<void> _send(OfflineDownload d) async {
    if (!_sync.isFor(d.userId)) return;
    await _sync.put(Collections.offline, d.courseId, Codec.offline(d));
  }

  @override
  Future<void> saveDownloads(List<OfflineDownload> downloads) =>
      guardStorage(() async {
        await _local.putAll(
          downloads.map(OfflineDownloadModel.fromEntity).toList(),
        );
        for (final d in downloads) {
          await _send(d);
        }
      });

  @override
  Future<void> deleteDownload(String id) => guardStorage(() async {
    final existing = _local.get(id);
    await _local.delete(id);
    if (existing != null && _sync.isFor(existing.userId)) {
      await _sync.remove(Collections.offline, existing.courseId);
    }
  });
}
