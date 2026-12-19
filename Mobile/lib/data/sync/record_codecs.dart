import 'dart:convert';
import 'dart:typed_data';

import '../../domain/entities/app_notification.dart';
import '../../domain/entities/app_settings.dart';
import '../../domain/entities/bookmark.dart';
import '../../domain/entities/certificate.dart';
import '../../domain/entities/course_progress.dart';
import '../../domain/entities/offline_download.dart';
import '../../core/utils/id_generator.dart';

/// The kinds of saved item the server accepts (see backend user-data.dto.ts).
class Collections {
  Collections._();

  static const bookmark = 'bookmark';
  static const progress = 'progress';
  static const activity = 'activity';
  static const offline = 'offline';
  static const certificate = 'certificate';
  static const notification = 'notification';
  static const settings = 'settings';
  static const profile = 'profile';
  static const photo = 'photo';
}

String _iso(DateTime t) => t.toUtc().toIso8601String();
DateTime _time(Object? v) => DateTime.parse(v as String).toLocal();
DateTime? _timeOrNull(Object? v) => v == null ? null : _time(v);

/// Turns the app's own objects into what is stored in PostgreSQL and back. Both directions live here, side by
/// side, so a field cannot be saved without also being loaded.
class Codec {
  Codec._();

  /// The id of an activity record: one per day.
  static String dayId(DateTime day) =>
      '${day.year.toString().padLeft(4, '0')}-${day.month.toString().padLeft(2, '0')}-${day.day.toString().padLeft(2, '0')}';

  // bookmarks (id = course id)
  static Map<String, dynamic> bookmark(Bookmark b) => {
    'createdAt': _iso(b.createdAt),
  };

  static Bookmark bookmarkFrom(
    String userId,
    String courseId,
    Map<String, dynamic> j,
  ) => Bookmark(
    id: IdGenerator.composite(userId, courseId),
    userId: userId,
    courseId: courseId,
    createdAt: _timeOrNull(j['createdAt']) ?? DateTime.now(),
  );

  // progress (id = course id)
  static Map<String, dynamic> progress(CourseProgress p) => {
    'totalLessons': p.totalLessons,
    'completedLessonIds': p.completedLessonIds,
    'lastLessonId': p.lastLessonId,
    'enrolledAt': _iso(p.enrolledAt),
    'lastAccessedAt': _iso(p.lastAccessedAt),
    'completedAt': p.completedAt == null ? null : _iso(p.completedAt!),
    'quizScores': p.quizScores,
    'learningSeconds': p.learningSeconds,
  };

  static CourseProgress progressFrom(
    String userId,
    String courseId,
    Map<String, dynamic> j,
  ) => CourseProgress(
    id: IdGenerator.composite(userId, courseId),
    userId: userId,
    courseId: courseId,
    totalLessons: (j['totalLessons'] as num?)?.toInt() ?? 0,
    completedLessonIds: [
      for (final e in (j['completedLessonIds'] as List? ?? const []))
        e.toString(),
    ],
    lastLessonId: j['lastLessonId'] as String?,
    enrolledAt: _timeOrNull(j['enrolledAt']) ?? DateTime.now(),
    lastAccessedAt: _timeOrNull(j['lastAccessedAt']) ?? DateTime.now(),
    completedAt: _timeOrNull(j['completedAt']),
    quizScores: {
      for (final e in (j['quizScores'] as Map? ?? const {}).entries)
        e.key.toString(): (e.value as num).toInt(),
    },
    learningSeconds: (j['learningSeconds'] as num?)?.toInt() ?? 0,
  );

  // certificates (id = certificate id)
  static Map<String, dynamic> certificate(Certificate c) => {
    'courseId': c.courseId,
    'courseTitle': c.courseTitle,
    'courseSubtitle': c.courseSubtitle,
    'recipientName': c.recipientName,
    'instructor': c.instructor,
    'credentialId': c.credentialId,
    'issuedAt': _iso(c.issuedAt),
    'durationMinutes': c.durationMinutes,
    'score': c.score,
    'downloadedAt': c.downloadedAt == null ? null : _iso(c.downloadedAt!),
    'sharedAt': c.sharedAt == null ? null : _iso(c.sharedAt!),
  };

  static Certificate certificateFrom(
    String userId,
    String id,
    Map<String, dynamic> j,
  ) => Certificate(
    id: id,
    userId: userId,
    courseId: j['courseId'] as String? ?? '',
    courseTitle: j['courseTitle'] as String? ?? '',
    courseSubtitle: j['courseSubtitle'] as String? ?? '',
    recipientName: j['recipientName'] as String? ?? '',
    instructor: j['instructor'] as String? ?? '',
    credentialId: j['credentialId'] as String? ?? '',
    issuedAt: _timeOrNull(j['issuedAt']) ?? DateTime.now(),
    durationMinutes: (j['durationMinutes'] as num?)?.toInt() ?? 0,
    score: (j['score'] as num?)?.toInt(),
    downloadedAt: _timeOrNull(j['downloadedAt']),
    sharedAt: _timeOrNull(j['sharedAt']),
  );

  // offline downloads (id = course id)
  static Map<String, dynamic> offline(OfflineDownload d) => {
    'sizeMb': d.sizeMb,
    'progress': d.progress,
    'paused': d.paused,
    'startedAt': _iso(d.startedAt),
    'completedAt': d.completedAt == null ? null : _iso(d.completedAt!),
    'lastOpenedAt': d.lastOpenedAt == null ? null : _iso(d.lastOpenedAt!),
  };

  static OfflineDownload offlineFrom(
    String userId,
    String courseId,
    Map<String, dynamic> j,
  ) => OfflineDownload(
    id: OfflineDownload.idFor(userId, courseId),
    userId: userId,
    courseId: courseId,
    sizeMb: (j['sizeMb'] as num?)?.toInt() ?? 0,
    progress: (j['progress'] as num?)?.toDouble() ?? 0,
    paused: j['paused'] == true,
    startedAt: _timeOrNull(j['startedAt']) ?? DateTime.now(),
    completedAt: _timeOrNull(j['completedAt']),
    lastOpenedAt: _timeOrNull(j['lastOpenedAt']),
  );

  // learning time (id = day)
  static Map<String, dynamic> activity(int seconds) => {'seconds': seconds};

  static int activitySeconds(Map<String, dynamic> j) =>
      (j['seconds'] as num?)?.toInt() ?? 0;

  // notifications the app made itself (id = notification id)
  static Map<String, dynamic> notification(AppNotification n) => {
    'title': n.title,
    'message': n.message,
    'type': n.type.name,
    'createdAt': _iso(n.createdAt),
    'isRead': n.isRead,
    'courseId': n.courseId,
  };

  static AppNotification notificationFrom(
    String userId,
    String id,
    Map<String, dynamic> j,
  ) => AppNotification(
    id: id,
    userId: userId,
    title: j['title'] as String? ?? '',
    message: j['message'] as String? ?? '',
    type: NotificationType.values.firstWhere(
      (t) => t.name == j['type'],
      orElse: () => NotificationType.system,
    ),
    createdAt: _timeOrNull(j['createdAt']) ?? DateTime.now(),
    isRead: j['isRead'] == true,
    courseId: j['courseId'] as String?,
  );

  // settings (id = "app")
  static Map<String, dynamic> settings(AppSettings s) => {
    'theme': s.theme.name,
    'language': s.language.code,
    'notificationsEnabled': s.notificationsEnabled,
    'learning': learningPreferences(s.learningPreferences),
  };

  static Map<String, dynamic> learningPreferences(LearningPreferences p) => {
    'autoPlayNextLesson': p.autoPlayNextLesson,
    'downloadOverWifiOnly': p.downloadOverWifiOnly,
    'emailNotifications': p.emailNotifications,
    'courseReminders': p.courseReminders,
    'productUpdates': p.productUpdates,
    'courseRecommendations': p.courseRecommendations,
    'dailyGoalMinutes': p.dailyGoalMinutes,
    'autoDeleteWatchedOffline': p.autoDeleteWatchedOffline,
    'textScalePercent': p.textScalePercent,
    'progressUpdates': p.progressUpdates,
  };

  static LearningPreferences learningPreferencesFrom(Map<String, dynamic> j) {
    const d = LearningPreferences();
    bool b(String k, bool fallback) => j[k] is bool ? j[k] as bool : fallback;
    int n(String k, int fallback) =>
        j[k] is num ? (j[k] as num).toInt() : fallback;
    return LearningPreferences(
      autoPlayNextLesson: b('autoPlayNextLesson', d.autoPlayNextLesson),
      downloadOverWifiOnly: b('downloadOverWifiOnly', d.downloadOverWifiOnly),
      emailNotifications: b('emailNotifications', d.emailNotifications),
      courseReminders: b('courseReminders', d.courseReminders),
      productUpdates: b('productUpdates', d.productUpdates),
      courseRecommendations: b(
        'courseRecommendations',
        d.courseRecommendations,
      ),
      dailyGoalMinutes: n('dailyGoalMinutes', d.dailyGoalMinutes),
      autoDeleteWatchedOffline: b(
        'autoDeleteWatchedOffline',
        d.autoDeleteWatchedOffline,
      ),
      textScalePercent: n('textScalePercent', d.textScalePercent),
      progressUpdates: b('progressUpdates', d.progressUpdates),
    );
  }

  // the parts of the profile the API's own profile does not have (id = "me")
  static Map<String, dynamic> profileExtras({
    required String department,
    required String jobTitle,
    required String employeeId,
    required int avatarColorIndex,
  }) => {
    'department': department,
    'jobTitle': jobTitle,
    'employeeId': employeeId,
    'avatarColorIndex': avatarColorIndex,
  };

  static Map<String, dynamic> photo(Uint8List bytes) => {
    'base64': base64Encode(bytes),
  };

  static Uint8List? photoFrom(Map<String, dynamic> j) {
    final text = j['base64'];
    return text is String && text.isNotEmpty ? base64Decode(text) : null;
  }
}
