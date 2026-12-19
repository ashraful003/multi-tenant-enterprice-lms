import 'dart:typed_data';

import '../../core/utils/id_generator.dart';
import '../datasources/local/hive_database.dart';
import '../datasources/local/preferences_data_source.dart';
import '../datasources/local/settings_local_data_source.dart';
import '../models/app_settings_model.dart';
import '../models/bookmark_model.dart';
import '../models/certificate_model.dart';
import '../models/course_progress_model.dart';
import '../models/notification_model.dart';
import '../models/offline_download_model.dart';
import '../models/user_model.dart';
import 'record_codecs.dart';
import 'sync_engine.dart';

/// Teaches the sync engine how to put each kind of item the server sends into the phone's cache.
/// Every applier returns true only when it changed something, so unchanged data does not redraw the screens.
class SyncBindings {
  SyncBindings({required this.db, required this.prefs, required this.settings});

  final HiveDatabase db;
  final PreferencesDataSource prefs;
  final SettingsLocalDataSource settings;

  void attach(SyncEngine engine) {
    engine
      ..register(Collections.bookmark, _bookmark)
      ..register(Collections.progress, _progress)
      ..register(Collections.certificate, _certificate)
      ..register(Collections.offline, _offline)
      ..register(Collections.activity, _activity)
      ..register(Collections.notification, _notification)
      ..register(Collections.settings, _settings)
      ..register(Collections.profile, _profile)
      ..register(Collections.photo, _photo);
  }

  Future<bool> _bookmark(RemoteRecord r, String userId) async {
    final key = IdGenerator.composite(userId, r.id);
    if (r.deleted) {
      if (!db.bookmarks.containsKey(key)) return false;
      await db.bookmarks.delete(key);
      return true;
    }
    if (db.bookmarks.containsKey(key)) return false;
    final item = Codec.bookmarkFrom(userId, r.id, r.data);
    await db.bookmarks.put(
      key,
      BookmarkModel(
        id: item.id,
        userId: item.userId,
        courseId: item.courseId,
        createdAt: item.createdAt,
      ),
    );
    return true;
  }

  Future<bool> _progress(RemoteRecord r, String userId) async {
    final key = IdGenerator.composite(userId, r.id);
    if (r.deleted) {
      if (!db.progress.containsKey(key)) return false;
      await db.progress.delete(key);
      return true;
    }
    final next = CourseProgressModel.fromEntity(
      Codec.progressFrom(userId, r.id, r.data),
    );
    if (db.progress.get(key) == next) return false;
    await db.progress.put(key, next);
    return true;
  }

  Future<bool> _certificate(RemoteRecord r, String userId) async {
    if (r.deleted) {
      if (!db.certificates.containsKey(r.id)) return false;
      await db.certificates.delete(r.id);
      return true;
    }
    final next = CertificateModel.fromEntity(
      Codec.certificateFrom(userId, r.id, r.data),
    );
    if (db.certificates.get(r.id) == next) return false;
    await db.certificates.put(r.id, next);
    return true;
  }

  Future<bool> _offline(RemoteRecord r, String userId) async {
    if (r.deleted) {
      final existing = db.offline.values
          .where((d) => d.userId == userId && d.courseId == r.id)
          .toList();
      if (existing.isEmpty) return false;
      await db.offline.deleteAll(existing.map((d) => d.id));
      return true;
    }
    final next = OfflineDownloadModel.fromEntity(
      Codec.offlineFrom(userId, r.id, r.data),
    );
    if (db.offline.get(next.id) == next) return false;
    await db.offline.put(next.id, next);
    return true;
  }

  Future<bool> _activity(RemoteRecord r, String userId) async {
    final key = '$userId|${r.id}';
    if (r.deleted) {
      if (!db.activity.containsKey(key)) return false;
      await db.activity.delete(key);
      return true;
    }
    final seconds = Codec.activitySeconds(r.data);
    if (db.activity.get(key) == seconds) return false;
    await db.activity.put(key, seconds);
    return true;
  }

  Future<bool> _notification(RemoteRecord r, String userId) async {
    if (r.deleted) {
      if (!db.notifications.containsKey(r.id)) return false;
      await db.notifications.delete(r.id);
      return true;
    }
    final next = NotificationModel.fromEntity(
      Codec.notificationFrom(userId, r.id, r.data),
    );
    if (db.notifications.get(r.id) == next) return false;
    await db.notifications.put(r.id, next);
    return true;
  }

  Future<bool> _settings(RemoteRecord r, String userId) async {
    if (r.deleted || r.id != 'app') return false;
    final j = r.data;
    var changed = false;
    final theme = j['theme'];
    if (theme is String && theme != prefs.themeMode) {
      await prefs.setThemeMode(theme);
      changed = true;
    }
    final language = j['language'];
    if (language is String && language != prefs.language) {
      await prefs.setLanguage(language);
      changed = true;
    }
    final notifications = j['notificationsEnabled'];
    if (notifications is bool && notifications != prefs.notificationsEnabled) {
      await prefs.setNotificationsEnabled(notifications);
      changed = true;
    }
    final learning = j['learning'];
    if (learning is Map) {
      final next = AppSettingsModel.fromEntity(
        Codec.learningPreferencesFrom(Map<String, dynamic>.from(learning)),
      );
      if (settings.get() != next) {
        await settings.save(next);
        changed = true;
      }
    }
    return changed;
  }

  Future<bool> _profile(RemoteRecord r, String userId) async {
    if (r.deleted || r.id != 'me') return false;
    final user = db.users.get(userId);
    if (user == null) return false;
    final j = r.data;
    final next = UserModel.fromEntity(
      user.copyWith(
        department: j['department'] as String? ?? user.department,
        jobTitle: j['jobTitle'] as String? ?? user.jobTitle,
        employeeId: j['employeeId'] as String? ?? user.employeeId,
        avatarColorIndex:
            (j['avatarColorIndex'] as num?)?.toInt() ?? user.avatarColorIndex,
      ),
    );
    if (next == user) return false;
    await db.users.put(userId, next);
    return true;
  }

  Future<bool> _photo(RemoteRecord r, String userId) async {
    if (r.id != 'me') return false;
    final user = db.users.get(userId);
    if (user == null) return false;
    final Uint8List? bytes = r.deleted ? null : Codec.photoFrom(r.data);
    if (bytes == null && user.photo == null) return false;
    final next = UserModel.fromEntity(
      bytes == null
          ? user.copyWith(removePhoto: true)
          : user.copyWith(photo: bytes),
    );
    await db.users.put(userId, next);
    return true;
  }
}
