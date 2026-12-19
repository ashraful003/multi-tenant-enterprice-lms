import 'dart:async';

import '../../core/errors/error_handler.dart';
import '../../core/errors/failures.dart';
import '../../domain/entities/app_notification.dart';
import '../../domain/entities/bookmark.dart';
import '../../domain/entities/certificate.dart';
import '../../domain/entities/course_progress.dart';
import '../../domain/repositories/bookmark_repository.dart';
import '../../domain/repositories/certificate_repository.dart';
import '../../domain/repositories/notification_repository.dart';
import '../../domain/repositories/progress_repository.dart';
import '../datasources/local/learning_local_data_source.dart';
import '../datasources/local/notification_local_data_source.dart';
import '../datasources/remote/api_client.dart';
import '../models/certificate_model.dart';
import '../models/course_progress_model.dart';
import '../models/notification_model.dart';
import '../sync/record_codecs.dart';
import '../sync/sync_engine.dart';

/// Each repository below saves on the phone first (so the app answers at once, even offline) and then hands the
/// change to the [SyncEngine], which stores it in PostgreSQL through the API.

class ProgressRepositoryImpl implements ProgressRepository {
  ProgressRepositoryImpl(this._local, this._sync);

  final ProgressLocalDataSource _local;
  final SyncEngine _sync;

  @override
  Future<List<CourseProgress>> getAllProgress(String userId) =>
      guardStorage(() async => _local.getAll(userId));

  @override
  Future<CourseProgress?> getProgress(String userId, String courseId) =>
      guardStorage(() async => _local.get(userId, courseId));

  @override
  Future<void> saveProgress(CourseProgress progress) => guardStorage(() async {
    await _local.save(CourseProgressModel.fromEntity(progress));
    if (_sync.isFor(progress.userId)) {
      await _sync.put(
        Collections.progress,
        progress.courseId,
        Codec.progress(progress),
      );
    }
  });

  @override
  Future<void> deleteProgress(String userId, String courseId) =>
      guardStorage(() async {
        await _local.delete(userId, courseId);
        if (_sync.isFor(userId)) {
          await _sync.remove(Collections.progress, courseId);
        }
      });
}

class BookmarkRepositoryImpl implements BookmarkRepository {
  BookmarkRepositoryImpl(this._local, this._sync);

  final BookmarkLocalDataSource _local;
  final SyncEngine _sync;

  @override
  Future<List<Bookmark>> getBookmarks(String userId) =>
      guardStorage(() async => _local.getAll(userId));

  @override
  Future<bool> isBookmarked(String userId, String courseId) =>
      guardStorage(() async => _local.exists(userId, courseId));

  @override
  Future<void> addBookmark(String userId, String courseId) =>
      guardStorage(() async {
        await _local.add(userId, courseId);
        if (_sync.isFor(userId)) {
          final saved = _local
              .getAll(userId)
              .where((b) => b.courseId == courseId);
          if (saved.isNotEmpty) {
            await _sync.put(
              Collections.bookmark,
              courseId,
              Codec.bookmark(saved.first),
            );
          }
        }
      });

  @override
  Future<void> removeBookmark(String userId, String courseId) =>
      guardStorage(() async {
        await _local.remove(userId, courseId);
        if (_sync.isFor(userId)) {
          await _sync.remove(Collections.bookmark, courseId);
        }
      });
}

class CertificateRepositoryImpl implements CertificateRepository {
  CertificateRepositoryImpl(this._local, this._sync);

  final CertificateLocalDataSource _local;
  final SyncEngine _sync;

  @override
  Future<List<Certificate>> getCertificates(String userId) =>
      guardStorage(() async => _local.getAll(userId));

  @override
  Future<Certificate?> getCertificateById(String id) =>
      guardStorage(() async => _local.get(id));

  @override
  Future<Certificate?> getCertificateForCourse(
    String userId,
    String courseId,
  ) => guardStorage(() async => _local.forCourse(userId, courseId));

  @override
  Future<void> saveCertificate(Certificate certificate) =>
      guardStorage(() async {
        await _local.save(CertificateModel.fromEntity(certificate));
        if (_sync.isFor(certificate.userId)) {
          await _sync.put(
            Collections.certificate,
            certificate.id,
            Codec.certificate(certificate),
          );
        }
      });
}

/// Notifications come from two places. The server's own feed (course announcements, reminders from trainers) is
/// loaded from the API and keeps the server's id behind a `srv:` prefix; reading or removing one of those is
/// sent back to the API. The ones the app makes itself (a lesson was completed) are stored as the person's
/// records.
class NotificationRepositoryImpl implements NotificationRepository {
  NotificationRepositoryImpl(this._local, this._sync, this._api);

  final NotificationLocalDataSource _local;
  final SyncEngine _sync;
  final ApiClient _api;

  static const serverPrefix = 'srv:';
  static const _freshFor = Duration(seconds: 20);
  DateTime? _loadedAt;

  static bool isFromServer(String id) => id.startsWith(serverPrefix);
  static String _serverId(String id) => id.substring(serverPrefix.length);

  @override
  Future<List<AppNotification>> getNotifications(String userId) =>
      guardStorage(() async {
        await _loadFeed(userId);
        return _local.getAll(userId);
      });

  /// Loads the server's feed into the phone's copy. Offline, the copy that is already here is used.
  Future<void> _loadFeed(String userId) async {
    final last = _loadedAt;
    if (!_sync.isFor(userId) ||
        (last != null && DateTime.now().difference(last) < _freshFor)) {
      return;
    }
    try {
      // changes made on this phone go first, or an item removed a moment ago would come back
      await _sync.flush().timeout(const Duration(seconds: 4));
      final data = await _api
          .get('/notifications')
          .timeout(const Duration(seconds: 8));
      final items = (data is Map ? data['items'] : null) as List? ?? const [];
      final existing = {for (final n in _local.getAll(userId)) n.id: n};
      final fresh = <NotificationModel>[];
      final seen = <String>{};
      for (final raw in items) {
        if (raw is! Map) continue;
        final id = '$serverPrefix${raw['id']}';
        seen.add(id);
        final read = raw['isRead'] == true || (existing[id]?.isRead ?? false);
        fresh.add(
          NotificationModel(
            id: id,
            userId: userId,
            title: raw['title']?.toString() ?? '',
            message: (raw['detailedMessage'] ?? raw['body'] ?? '').toString(),
            type: _typeOf(raw['category']?.toString() ?? ''),
            createdAt:
                DateTime.tryParse(raw['createdAt']?.toString() ?? '')
                    ?.toLocal() ??
                DateTime.now(),
            isRead: read,
            courseId: null,
          ),
        );
      }
      await _local.saveAll(fresh);
      // removed on the server (or on another phone): remove here too
      for (final id in existing.keys.where(isFromServer)) {
        if (!seen.contains(id)) await _local.delete(id);
      }
      _loadedAt = DateTime.now();
    } on Object {
      // no connection: show what the phone has
    }
  }

  static NotificationType _typeOf(String category) {
    final c = category.toUpperCase();
    if (c.contains('COURSE')) return NotificationType.newCourse;
    if (c.contains('REMIND') || c.contains('DEADLINE')) {
      return NotificationType.reminder;
    }
    if (c.contains('CERT')) return NotificationType.certificate;
    return NotificationType.system;
  }

  @override
  Future<void> addNotification(AppNotification notification) => guardStorage(
    () async {
      await _local.save(NotificationModel.fromEntity(notification));
      if (!isFromServer(notification.id) && _sync.isFor(notification.userId)) {
        await _sync.put(
          Collections.notification,
          notification.id,
          Codec.notification(notification),
        );
      }
    },
  );

  @override
  Future<void> markAsRead(String id) => guardStorage(() async {
    final n = _local.get(id);
    if (n == null) throw const NotFoundFailure('Notification not found.');
    final read = n.copyWith(isRead: true);
    await _local.save(NotificationModel.fromEntity(read));
    if (!_sync.isFor(n.userId)) return;
    if (isFromServer(id)) {
      await _sync.call('POST', '/notifications/${_serverId(id)}/read');
    } else {
      await _sync.put(Collections.notification, id, Codec.notification(read));
    }
  });

  @override
  Future<void> markAllAsRead(String userId) => guardStorage(() async {
    final unread = _local.getAll(userId).where((n) => !n.isRead).toList();
    await _local.saveAll([
      for (final n in unread)
        NotificationModel.fromEntity(n.copyWith(isRead: true)),
    ]);
    if (!_sync.isFor(userId)) return;
    if (unread.any((n) => isFromServer(n.id))) {
      await _sync.call('POST', '/notifications/read-all');
    }
    for (final n in unread.where((n) => !isFromServer(n.id))) {
      await _sync.put(
        Collections.notification,
        n.id,
        Codec.notification(n.copyWith(isRead: true)),
      );
    }
  });

  @override
  Future<void> deleteNotification(String id) => guardStorage(() async {
    final n = _local.get(id);
    await _local.delete(id);
    if (n == null || !_sync.isFor(n.userId)) return;
    if (isFromServer(id)) {
      await _sync.call('DELETE', '/notifications/${_serverId(id)}');
    } else {
      await _sync.remove(Collections.notification, id);
    }
  });

  /// Nothing is made up on the phone any more: notifications come from the server.
  @override
  Future<void> ensureSeeded(String userId) async {}
}
