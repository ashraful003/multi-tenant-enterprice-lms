import 'dart:math' as math;

import '../../core/errors/failures.dart';
import '../entities/course.dart';
import '../entities/offline_download.dart';
import '../repositories/offline_repository.dart';

abstract final class OfflineLimits {
  static const int quotaMb = 5 * 1024;

  static const double speedMbPerSecond = 1.5;

  static int sizeFor(Course course) =>
      math.max(60, course.durationMinutes * 3 + course.lessonCount * 12);

  static int minutesLeft(OfflineDownload d) {
    final leftMb = d.sizeMb - d.downloadedMb;
    return math.max(1, (leftMb / speedMbPerSecond / 60).ceil());
  }
}

class GetDownloads {
  const GetDownloads(this._repo);
  final OfflineRepository _repo;

  Future<List<OfflineDownload>> call(String userId) async {
    final list = await _repo.getDownloads(userId);
    list.sort((a, b) => b.startedAt.compareTo(a.startedAt));
    return list;
  }
}

class StartDownload {
  const StartDownload(this._repo);
  final OfflineRepository _repo;

  Future<OfflineDownload> call({
    required String userId,
    required Course course,
    List<OfflineDownload> existing = const [],
    DateTime? now,
  }) async {
    final id = OfflineDownload.idFor(userId, course.id);
    final current = existing.where((d) => d.id == id).firstOrNull;
    if (current != null) {
      if (current.isComplete || !current.paused) return current;
      final resumed = current.copyWith(paused: false);
      await _repo.saveDownload(resumed);
      return resumed;
    }
    final size = OfflineLimits.sizeFor(course);
    final used = existing.fold(0, (sum, d) => sum + d.sizeMb);
    if (used + size > OfflineLimits.quotaMb) {
      throw const ValidationFailure(
        'Not enough offline storage. Remove a download and try again.',
      );
    }
    final download = OfflineDownload(
      id: id,
      userId: userId,
      courseId: course.id,
      sizeMb: size,
      startedAt: now ?? DateTime.now(),
    );
    await _repo.saveDownload(download);
    return download;
  }
}

class SaveDownloads {
  const SaveDownloads(this._repo);
  final OfflineRepository _repo;

  Future<void> call(List<OfflineDownload> downloads) =>
      _repo.saveDownloads(downloads);

  static List<OfflineDownload> advance(
    List<OfflineDownload> downloads,
    Duration elapsed, {
    DateTime? now,
  }) {
    final seconds = elapsed.inMilliseconds / 1000;
    return [
      for (final d in downloads)
        if (d.isComplete || d.paused)
          d
        else
          () {
            final next =
                (d.progress +
                        OfflineLimits.speedMbPerSecond * seconds / d.sizeMb)
                    .clamp(0.0, 1.0);
            return next >= 1
                ? d.copyWith(progress: 1, completedAt: now ?? DateTime.now())
                : d.copyWith(progress: next);
          }(),
    ];
  }
}

class RemoveDownload {
  const RemoveDownload(this._repo);
  final OfflineRepository _repo;

  Future<void> call(String id) => _repo.deleteDownload(id);
}

abstract final class WatchedDownloads {
  static List<OfflineDownload> select(
    List<OfflineDownload> downloads,
    Set<String> completedCourseIds,
  ) => [
    for (final d in downloads)
      if (d.isComplete && completedCourseIds.contains(d.courseId)) d,
  ];
}
