import '../entities/offline_download.dart';

abstract class OfflineRepository {
  Future<List<OfflineDownload>> getDownloads(String userId);
  Future<void> saveDownload(OfflineDownload download);
  Future<void> saveDownloads(List<OfflineDownload> downloads);
  Future<void> deleteDownload(String id);
}
