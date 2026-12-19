/// Runs the phone's real repositories (sign-in, progress, bookmarks, certificates, downloads, settings,
/// notifications, community, organization) against a running API and PostgreSQL, on two "phones" that share
/// nothing but the server. Skipped unless --dart-define supplies:
///   LIVE_API_URL    e.g. http://localhost:4100/api/v1
///   LIVE_JOIN_CODE  the join code of a test organization with a free seat
library;

import 'dart:io';
import 'dart:typed_data';

import 'package:flutter_test/flutter_test.dart';
import 'package:proshikhon/core/errors/failures.dart';
import 'package:proshikhon/data/datasources/local/activity_local_data_source.dart';
import 'package:proshikhon/data/datasources/local/auth_local_data_source.dart';
import 'package:proshikhon/data/datasources/local/community_local_data_source.dart';
import 'package:proshikhon/data/datasources/local/hive_database.dart';
import 'package:proshikhon/data/datasources/local/learning_local_data_source.dart';
import 'package:proshikhon/data/datasources/local/notification_local_data_source.dart';
import 'package:proshikhon/data/datasources/local/offline_local_data_source.dart';
import 'package:proshikhon/data/datasources/local/organization_local_data_source.dart';
import 'package:proshikhon/data/datasources/local/preferences_data_source.dart';
import 'package:proshikhon/data/datasources/local/settings_local_data_source.dart';
import 'package:proshikhon/data/datasources/remote/api_client.dart';
import 'package:proshikhon/data/datasources/remote/auth_session.dart';
import 'package:proshikhon/data/datasources/remote/course_remote_data_source.dart';
import 'package:proshikhon/data/repositories/activity_repository_impl.dart';
import 'package:proshikhon/data/repositories/auth_repository_impl.dart';
import 'package:proshikhon/data/repositories/community_repository_impl.dart';
import 'package:proshikhon/data/repositories/learning_repositories_impl.dart';
import 'package:proshikhon/data/repositories/offline_repository_impl.dart';
import 'package:proshikhon/data/repositories/organization_repository_impl.dart';
import 'package:proshikhon/data/repositories/settings_repository_impl.dart';
import 'package:proshikhon/data/sync/hive_sync_store.dart';
import 'package:proshikhon/data/sync/sync_bindings.dart';
import 'package:proshikhon/data/sync/sync_engine.dart';
import 'package:proshikhon/domain/entities/app_notification.dart';
import 'package:proshikhon/domain/entities/app_settings.dart';
import 'package:proshikhon/domain/entities/certificate.dart';
import 'package:proshikhon/domain/entities/course_progress.dart';
import 'package:proshikhon/domain/entities/discussion_post.dart';
import 'package:proshikhon/domain/entities/offline_download.dart';
import 'package:proshikhon/domain/usecases/organization_usecases.dart';
import 'package:shared_preferences/shared_preferences.dart';

const apiUrl = String.fromEnvironment('LIVE_API_URL');
const joinCode = String.fromEnvironment('LIVE_JOIN_CODE');
const _skip = 'set LIVE_API_URL and LIVE_JOIN_CODE to run against a server';

/// One phone: its own storage folder and its own sign-in, wired like the app wires them.
class Phone {
  Phone._(this.dir);

  final Directory dir;
  late final HiveDatabase db;
  late final PreferencesDataSource prefs;
  late final ApiClient api;
  late final SyncEngine sync;
  late final AuthRepositoryImpl auth;
  late final ProgressRepositoryImpl progress;
  late final BookmarkRepositoryImpl bookmarks;
  late final CertificateRepositoryImpl certificates;
  late final NotificationRepositoryImpl notifications;
  late final OfflineRepositoryImpl offline;
  late final ActivityRepositoryImpl activity;
  late final CommunityRepositoryImpl community;
  late final OrganizationRepositoryImpl orgs;
  late final SettingsRepositoryImpl settings;

  static Future<Phone> open(String name) async {
    final phone = Phone._(
      await Directory.systemTemp.createTemp('proshikhon_$name'),
    );
    phone.db = HiveDatabase.instance;
    await phone.db.initAt(phone.dir.path);
    SharedPreferences.setMockInitialValues({});
    phone.prefs = PreferencesDataSource(await SharedPreferences.getInstance());
    final db = phone.db;
    final settingsSource = SettingsLocalDataSource(db);
    phone.api = ApiClient(
      baseUrl: apiUrl,
      session: AuthSession(MemoryTokenStore()),
    );
    phone.sync = SyncEngine(
      api: HttpRecordsApi(phone.api),
      store: HiveSyncStore(db),
    );
    SyncBindings(
      db: db,
      prefs: phone.prefs,
      settings: settingsSource,
    ).attach(phone.sync);
    phone.auth = AuthRepositoryImpl(
      AuthLocalDataSource(db),
      phone.prefs,
      api: phone.api,
      sync: phone.sync,
      db: db,
    );
    phone.progress = ProgressRepositoryImpl(
      ProgressLocalDataSource(db),
      phone.sync,
    );
    phone.bookmarks = BookmarkRepositoryImpl(
      BookmarkLocalDataSource(db),
      phone.sync,
    );
    phone.certificates = CertificateRepositoryImpl(
      CertificateLocalDataSource(db),
      phone.sync,
    );
    phone.notifications = NotificationRepositoryImpl(
      NotificationLocalDataSource(db),
      phone.sync,
      phone.api,
    );
    phone.offline = OfflineRepositoryImpl(
      OfflineLocalDataSource(db),
      phone.sync,
    );
    phone.activity = ActivityRepositoryImpl(
      ActivityLocalDataSource(db),
      phone.sync,
    );
    phone.community = CommunityRepositoryImpl(
      CommunityLocalDataSource(db),
      phone.api,
    );
    phone.orgs = OrganizationRepositoryImpl(
      OrganizationLocalDataSource(db),
      phone.api,
    );
    phone.settings = SettingsRepositoryImpl(
      prefs: phone.prefs,
      local: settingsSource,
      db: db,
      sync: phone.sync,
    );
    return phone;
  }

  Future<void> close() async {
    sync.stop();
    await db.close();
    await dir.delete(recursive: true);
  }
}

void main() {
  final stamp = DateTime.now().millisecondsSinceEpoch;
  final email = 'antiskip-test-phone-flutter-$stamp@example.com';
  const password = 'Phone@1234';
  const course = 'flutter-live-course';
  final photo = Uint8List.fromList(List.generate(300, (i) => i % 251));

  test(
    'the course catalogue arrives with its lessons',
    () async {
      final api = ApiClient(
        baseUrl: apiUrl,
        session: AuthSession(MemoryTokenStore()),
      );
      final loaded = await CourseRemoteDataSource(api).getCourses();
      expect(loaded.lessons, isNotEmpty);
      expect(loaded.courses.where((c) => c.lessonIds.isNotEmpty), isNotEmpty);
    },
    skip: apiUrl.isEmpty || joinCode.isEmpty ? _skip : null,
  );

  test(
    'what a learner does on one phone is stored in PostgreSQL and arrives on another',
    () async {
      // ---------- phone 1 ----------
      final one = await Phone.open('one');
      await one.auth.register(
        fullName: 'Flutter Phone Test',
        email: email,
        phone: '',
        password: password,
      );
      expect(
        one.api.session.accessToken,
        isNull,
        reason: 'registering does not leave a session open',
      );

      await expectLater(
        one.auth.login(
          identifier: email,
          password: 'Wrong@1234',
          rememberMe: true,
        ),
        throwsA(isA<AuthFailure>()),
      );
      var user = await one.auth.login(
        identifier: email,
        password: password,
        rememberMe: true,
      );
      expect(user.hasOrganization, isFalse);
      expect(user.passwordHash, isEmpty);

      // joins with the code, then confirms
      final org = await FindOrganizationByCode(one.orgs)(joinCode);
      user = await JoinOrganization(one.orgs, one.auth)(
        user: user,
        organizationId: org.id,
      );
      expect(user.organizationId, org.id);

      user = await one.auth.updateProfile(
        user.copyWith(
          fullName: 'Flutter Phone Tester',
          location: 'Dhaka',
          bio: 'Learning on two phones',
          department: 'Quality',
          jobTitle: 'Test Engineer',
          employeeId: 'EMP-77',
          photo: photo,
        ),
      );

      final now = DateTime.now();
      await one.progress.saveProgress(
        CourseProgress(
          id: '${user.id}__$course',
          userId: user.id,
          courseId: course,
          totalLessons: 5,
          completedLessonIds: const ['l1', 'l2'],
          lastLessonId: 'l2',
          enrolledAt: now,
          lastAccessedAt: now,
          quizScores: const {'q1': 80},
          learningSeconds: 600,
        ),
      );
      await one.bookmarks.addBookmark(user.id, course);
      await one.bookmarks.addBookmark(user.id, 'removed-later');
      await one.bookmarks.removeBookmark(user.id, 'removed-later');
      await one.activity.addSeconds(user.id, DateTime(2026, 12, 15), 300);
      await one.activity.addSeconds(user.id, DateTime(2026, 12, 15), 120);
      await one.offline.saveDownload(
        OfflineDownload(
          id: OfflineDownload.idFor(user.id, course),
          userId: user.id,
          courseId: course,
          sizeMb: 120,
          startedAt: now,
        ),
      );
      await one.certificates.saveCertificate(
        Certificate(
          id: 'cert-$stamp',
          userId: user.id,
          courseId: course,
          courseTitle: 'Flutter Live Course',
          courseSubtitle: 'End to end',
          recipientName: user.fullName,
          instructor: 'Ahmad Rahman',
          credentialId: 'PSK-$stamp',
          issuedAt: now,
          durationMinutes: 90,
          score: 91,
        ),
      );
      await one.notifications.addNotification(
        AppNotification(
          id: 'note-$stamp',
          userId: user.id,
          title: 'Lesson completed',
          message: 'You finished lesson 2',
          type: NotificationType.lessonCompleted,
          createdAt: now,
          courseId: course,
        ),
      );
      await one.settings.setTheme(AppThemePreference.dark);
      await one.settings.setLanguage(AppLanguage.bangla);
      await one.settings.saveLearningPreferences(
        const LearningPreferences(dailyGoalMinutes: 45, textScalePercent: 110),
      );

      final post = await one.community.savePost(
        DiscussionPost(
          id: 'temp',
          authorId: user.id,
          authorName: user.fullName,
          title: 'How do two phones share progress?',
          body: 'Asked from the Flutter live test.',
          createdAt: now,
          tags: const ['sync'],
        ),
      );
      expect(
        post.id,
        isNot('temp'),
        reason: 'the server gives the post its real id',
      );
      final liked = await one.community.savePost(
        post.copyWith(likedBy: [user.id]),
      );
      expect(liked.likedBy, [user.id]);

      expect(
        await one.sync.flush(),
        isTrue,
        reason: 'everything has been sent',
      );
      expect(one.sync.pendingCount, 0);

      await one.auth.logout();
      expect(
        one.db.progress.isEmpty,
        isTrue,
        reason: 'nothing of the person stays on the phone',
      );
      expect(one.db.users.isEmpty, isTrue);
      await one.close();

      // ---------- phone 2: a different folder and a fresh sign-in ----------
      final two = await Phone.open('two');
      expect(two.db.progress.isEmpty, isTrue);
      final seen = await two.auth.login(
        identifier: email,
        password: password,
        rememberMe: true,
      );

      expect(seen.id, user.id);
      expect(seen.fullName, 'Flutter Phone Tester');
      expect(seen.location, 'Dhaka');
      expect(seen.bio, 'Learning on two phones');
      expect(seen.organizationId, org.id);
      expect(seen.department, 'Quality');
      expect(seen.jobTitle, 'Test Engineer');
      expect(seen.employeeId, 'EMP-77');
      expect(seen.photo, photo);

      final loaded = await two.progress.getProgress(user.id, course);
      expect(loaded, isNotNull);
      expect(loaded!.completedLessonIds, ['l1', 'l2']);
      expect(loaded.quizScores, {'q1': 80});
      expect(loaded.learningSeconds, 600);
      expect(loaded.totalLessons, 5);

      expect(await two.bookmarks.isBookmarked(user.id, course), isTrue);
      expect(
        await two.bookmarks.isBookmarked(user.id, 'removed-later'),
        isFalse,
      );
      expect(
        (await two.activity.getActivity(user.id)).days[DateTime(2026, 12, 15)],
        420,
      );
      final downloads = await two.offline.getDownloads(user.id);
      expect(downloads.single.sizeMb, 120);
      final certs = await two.certificates.getCertificates(user.id);
      expect(certs.single.credentialId, 'PSK-$stamp');
      expect(certs.single.score, 91);
      final notes = await two.notifications.getNotifications(user.id);
      expect(
        notes.any(
          (n) => n.id == 'note-$stamp' && n.title == 'Lesson completed',
        ),
        isTrue,
      );
      expect(two.prefs.themeMode, 'dark');
      expect(two.prefs.language, AppLanguage.bangla.code);
      final learning = two.settings.getSettings().learningPreferences;
      expect(learning.dailyGoalMinutes, 45);
      expect(learning.textScalePercent, 110);

      final posts = await two.community.getPosts();
      final mine = posts.firstWhere((p) => p.id == post.id);
      expect(mine.likedBy, [user.id]);
      expect(mine.tags, ['sync']);

      // a change on phone 2 reaches the server
      await two.bookmarks.removeBookmark(user.id, course);
      await two.progress.deleteProgress(user.id, course);
      expect(await two.sync.flush(), isTrue);
      await two.auth.logout();
      await two.close();

      // ---------- phone 3: sees the change ----------
      final three = await Phone.open('three');
      await three.auth.login(
        identifier: email,
        password: password,
        rememberMe: true,
      );
      expect(await three.bookmarks.isBookmarked(user.id, course), isFalse);
      expect(await three.progress.getProgress(user.id, course), isNull);
      expect((await three.certificates.getCertificates(user.id)).length, 1);

      // changing the password ends every sign-in; this phone is handed new tokens and stays in
      final before = three.api.session.refreshToken;
      await three.auth.changePassword(
        userId: user.id,
        currentPassword: password,
        newPassword: 'Phone@5678',
      );
      expect(three.api.session.refreshToken, isNot(before));
      await three.bookmarks.addBookmark(user.id, 'after-password-change');
      expect(await three.sync.flush(), isTrue);
      await three.auth.changePassword(
        userId: user.id,
        currentPassword: 'Phone@5678',
        newPassword: password,
      );
      await three.auth.logout();
      await three.close();
    },
    skip: apiUrl.isEmpty || joinCode.isEmpty ? _skip : null,
    timeout: const Timeout(Duration(minutes: 2)),
  );

  test(
    'offline changes wait on the phone and reach the server when it is back',
    () async {
      final phone = await Phone.open('offline');
      final good = phone.api;
      var user = await phone.auth.login(
        identifier: email,
        password: password,
        rememberMe: true,
      );

      // the server cannot be reached: point this phone at a dead port
      final dead = ApiClient(
        baseUrl: 'http://127.0.0.1:9/api/v1',
        session: good.session,
      );
      final offlineSync = SyncEngine(
        api: HttpRecordsApi(dead),
        store: HiveSyncStore(phone.db),
      )..start(user.id);
      final repo = BookmarkRepositoryImpl(
        BookmarkLocalDataSource(phone.db),
        offlineSync,
      );
      await repo.addBookmark(user.id, 'made-offline');
      expect(
        await repo.isBookmarked(user.id, 'made-offline'),
        isTrue,
        reason: 'works at once on the phone',
      );
      expect(await offlineSync.flush(), isFalse);
      expect(offlineSync.pendingCount, 1);
      offlineSync.stop();

      // back online: the same outbox is sent
      phone.sync.start(user.id);
      expect(phone.sync.pendingCount, 1);
      expect(await phone.sync.flush(), isTrue);
      await phone.auth.logout();
      await phone.close();

      final other = await Phone.open('offline2');
      user = await other.auth.login(
        identifier: email,
        password: password,
        rememberMe: true,
      );
      expect(
        await other.bookmarks.isBookmarked(user.id, 'made-offline'),
        isTrue,
      );
      await other.auth.logout();
      await other.close();
    },
    skip: apiUrl.isEmpty || joinCode.isEmpty ? _skip : null,
    timeout: const Timeout(Duration(minutes: 2)),
  );
}
