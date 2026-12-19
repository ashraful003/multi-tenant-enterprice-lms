import 'package:flutter_test/flutter_test.dart';
import 'package:proshikhon/core/errors/failures.dart';
import 'fixtures/dummy_data.dart';
import 'package:proshikhon/domain/entities/offline_download.dart';
import 'package:proshikhon/domain/repositories/offline_repository.dart';
import 'package:proshikhon/domain/usecases/offline_usecases.dart';

class _Offline implements OfflineRepository {
  final Map<String, OfflineDownload> store = {};

  @override
  Future<List<OfflineDownload>> getDownloads(String userId) async =>
      store.values.where((d) => d.userId == userId).toList();
  @override
  Future<void> saveDownload(OfflineDownload download) async =>
      store[download.id] = download;
  @override
  Future<void> saveDownloads(List<OfflineDownload> downloads) async {
    for (final d in downloads) {
      store[d.id] = d;
    }
  }

  @override
  Future<void> deleteDownload(String id) async => store.remove(id);
}

void main() {
  final course = DummyData.catalog().courses.first;

  OfflineDownload download({
    double progress = 0,
    bool paused = false,
    int sizeMb = 150,
  }) => OfflineDownload(
    id: 'u_c',
    userId: 'u',
    courseId: 'c',
    sizeMb: sizeMb,
    startedAt: DateTime(2026),
    progress: progress,
    paused: paused,
  );

  test('advance moves a running download by the simulated speed', () {
    final next = SaveDownloads.advance([
      download(),
    ], const Duration(seconds: 10));
    expect(next.single.progress, closeTo(0.1, 1e-9));
    expect(next.single.isComplete, isFalse);
  });

  test('advance leaves paused and finished downloads alone', () {
    final paused = download(progress: 0.4, paused: true);
    final done = download(progress: 1);
    expect(SaveDownloads.advance([paused, done], const Duration(seconds: 30)), [
      paused,
      done,
    ]);
  });

  test('advance completes a download and stamps completedAt', () {
    final now = DateTime(2026, 9, 24);
    final next = SaveDownloads.advance(
      [download(progress: 0.99)],
      const Duration(seconds: 60),
      now: now,
    ).single;
    expect(next.progress, 1);
    expect(next.completedAt, now);
    expect(next.downloadedMb, next.sizeMb);
  });

  test('StartDownload creates once and resumes a paused download', () async {
    final repo = _Offline();
    final start = StartDownload(repo);
    final first = await start(userId: 'u', course: course);
    expect(first.id, OfflineDownload.idFor('u', course.id));
    expect(first.sizeMb, OfflineLimits.sizeFor(course));
    expect(repo.store, hasLength(1));

    final paused = first.copyWith(paused: true);
    final resumed = await start(
      userId: 'u',
      course: course,
      existing: [paused],
    );
    expect(resumed.paused, isFalse);
    expect(repo.store, hasLength(1));
  });

  test('StartDownload refuses a course that exceeds the quota', () async {
    final repo = _Offline();
    final full = OfflineDownload(
      id: 'u_other',
      userId: 'u',
      courseId: 'other',
      sizeMb: OfflineLimits.quotaMb - 10,
      startedAt: DateTime(2026),
    );
    expect(
      () => StartDownload(repo)(userId: 'u', course: course, existing: [full]),
      throwsA(isA<ValidationFailure>()),
    );
    expect(repo.store, isEmpty);
  });

  test('WatchedDownloads picks finished downloads of completed courses', () {
    final done = download(progress: 1);
    final active = OfflineDownload(
      id: 'u_x',
      userId: 'u',
      courseId: 'x',
      sizeMb: 100,
      startedAt: DateTime(2026),
      progress: 0.5,
    );
    expect(WatchedDownloads.select([done, active], {'c', 'x'}), [done]);
    expect(WatchedDownloads.select([done, active], {}), isEmpty);
  });

  test('minutesLeft is at least one while downloading', () {
    expect(OfflineLimits.minutesLeft(download(progress: 0.999)), 1);
    expect(OfflineLimits.minutesLeft(download(sizeMb: 900)), 10);
  });
}
