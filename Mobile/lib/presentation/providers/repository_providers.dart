library;

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../data/datasources/local/auth_local_data_source.dart';
import '../../data/datasources/local/community_local_data_source.dart';
import '../../data/datasources/local/activity_local_data_source.dart';
import '../../data/datasources/local/offline_local_data_source.dart';
import '../../data/datasources/local/course_local_data_source.dart';
import '../../data/datasources/local/hive_database.dart';
import '../../data/datasources/local/learning_local_data_source.dart';
import '../../data/datasources/local/notification_local_data_source.dart';
import '../../data/datasources/local/organization_local_data_source.dart';
import '../../data/datasources/local/preferences_data_source.dart';
import '../../data/datasources/local/settings_local_data_source.dart';
import '../../data/datasources/remote/api_client.dart';
import '../../data/datasources/remote/auth_session.dart';
import '../../data/datasources/remote/course_remote_data_source.dart';
import '../../data/repositories/auth_repository_impl.dart';
import '../../data/repositories/community_repository_impl.dart';
import '../../data/repositories/activity_repository_impl.dart';
import '../../data/repositories/offline_repository_impl.dart';
import '../../data/repositories/course_repository_impl.dart';
import '../../data/repositories/learning_repositories_impl.dart';
import '../../data/repositories/organization_repository_impl.dart';
import '../../data/repositories/settings_repository_impl.dart';
import '../../data/sync/hive_sync_store.dart';
import '../../data/sync/sync_bindings.dart';
import '../../data/sync/sync_engine.dart';
import '../../domain/repositories/auth_repository.dart';
import '../../domain/repositories/bookmark_repository.dart';
import '../../domain/repositories/category_repository.dart';
import '../../domain/repositories/certificate_repository.dart';
import '../../domain/repositories/community_repository.dart';
import '../../domain/repositories/activity_repository.dart';
import '../../domain/repositories/offline_repository.dart';
import '../../domain/repositories/course_repository.dart';
import '../../domain/repositories/notification_repository.dart';
import '../../domain/repositories/organization_repository.dart';
import '../../domain/repositories/progress_repository.dart';
import '../../domain/repositories/settings_repository.dart';

final sharedPreferencesProvider = Provider<SharedPreferences>(
  (ref) => throw UnimplementedError('sharedPreferencesProvider not overridden'),
);

final _hiveProvider = Provider<HiveDatabase>((ref) => HiveDatabase.instance);

final _prefsSourceProvider = Provider<PreferencesDataSource>(
  (ref) => PreferencesDataSource(ref.watch(sharedPreferencesProvider)),
);

final _authSourceProvider = Provider<AuthLocalDataSource>(
  (ref) => AuthLocalDataSource(ref.watch(_hiveProvider)),
);

final _courseSourceProvider = Provider<CourseLocalDataSource>(
  (ref) => CourseLocalDataSource(ref.watch(_hiveProvider)),
);

final _progressSourceProvider = Provider<ProgressLocalDataSource>(
  (ref) => ProgressLocalDataSource(ref.watch(_hiveProvider)),
);

final _bookmarkSourceProvider = Provider<BookmarkLocalDataSource>(
  (ref) => BookmarkLocalDataSource(ref.watch(_hiveProvider)),
);

final _certificateSourceProvider = Provider<CertificateLocalDataSource>(
  (ref) => CertificateLocalDataSource(ref.watch(_hiveProvider)),
);

final _notificationSourceProvider = Provider<NotificationLocalDataSource>(
  (ref) => NotificationLocalDataSource(ref.watch(_hiveProvider)),
);

final _organizationSourceProvider = Provider<OrganizationLocalDataSource>(
  (ref) => OrganizationLocalDataSource(ref.watch(_hiveProvider)),
);

final _communitySourceProvider = Provider<CommunityLocalDataSource>(
  (ref) => CommunityLocalDataSource(ref.watch(_hiveProvider)),
);

final _offlineSourceProvider = Provider<OfflineLocalDataSource>(
  (ref) => OfflineLocalDataSource(ref.watch(_hiveProvider)),
);

final _activitySourceProvider = Provider<ActivityLocalDataSource>(
  (ref) => ActivityLocalDataSource(ref.watch(_hiveProvider)),
);

final _settingsSourceProvider = Provider<SettingsLocalDataSource>(
  (ref) => SettingsLocalDataSource(ref.watch(_hiveProvider)),
);

/// Where the two sign-in tokens are kept: the phone's secure storage (tests replace it with memory).
final tokenStoreProvider = Provider<TokenStore>((ref) => SecureTokenStore());

final authSessionProvider = Provider<AuthSession>(
  (ref) => AuthSession(ref.watch(tokenStoreProvider)),
);

/// The one connection to the API. Its address comes from `--dart-define=API_URL=...` (see Mobile/README.md).
final apiClientProvider = Provider<ApiClient>(
  (ref) => ApiClient(session: ref.watch(authSessionProvider)),
);

/// Sends everything the person saves to PostgreSQL and loads it back (on sign-in, on a new phone, after offline).
final syncEngineProvider = Provider<SyncEngine>((ref) {
  final engine = SyncEngine(
    api: HttpRecordsApi(ref.watch(apiClientProvider)),
    store: HiveSyncStore(ref.watch(_hiveProvider)),
    flushDelay: const Duration(seconds: 1),
  );
  SyncBindings(
    db: ref.watch(_hiveProvider),
    prefs: ref.watch(_prefsSourceProvider),
    settings: ref.watch(_settingsSourceProvider),
  ).attach(engine);
  ref.onDispose(engine.stop);
  return engine;
});

final authRepositoryProvider = Provider<AuthRepository>(
  (ref) => AuthRepositoryImpl(
    ref.watch(_authSourceProvider),
    ref.watch(_prefsSourceProvider),
    api: ref.watch(apiClientProvider),
    sync: ref.watch(syncEngineProvider),
    db: ref.watch(_hiveProvider),
  ),
);

final courseRemoteDataSourceProvider = Provider<CourseRemoteDataSource>(
  (ref) => CourseRemoteDataSource(ref.watch(apiClientProvider)),
);

final courseRepositoryProvider = Provider<CourseRepository>(
  (ref) => CourseRepositoryImpl(
    ref.watch(_courseSourceProvider),
    ref.watch(courseRemoteDataSourceProvider),
  ),
);

final categoryRepositoryProvider = Provider<CategoryRepository>(
  (ref) => CategoryRepositoryImpl(
    ref.watch(_courseSourceProvider),
    ref.watch(courseRemoteDataSourceProvider),
  ),
);

final progressRepositoryProvider = Provider<ProgressRepository>(
  (ref) => ProgressRepositoryImpl(
    ref.watch(_progressSourceProvider),
    ref.watch(syncEngineProvider),
  ),
);

final bookmarkRepositoryProvider = Provider<BookmarkRepository>(
  (ref) => BookmarkRepositoryImpl(
    ref.watch(_bookmarkSourceProvider),
    ref.watch(syncEngineProvider),
  ),
);

final certificateRepositoryProvider = Provider<CertificateRepository>(
  (ref) => CertificateRepositoryImpl(
    ref.watch(_certificateSourceProvider),
    ref.watch(syncEngineProvider),
  ),
);

final notificationRepositoryProvider = Provider<NotificationRepository>(
  (ref) => NotificationRepositoryImpl(
    ref.watch(_notificationSourceProvider),
    ref.watch(syncEngineProvider),
    ref.watch(apiClientProvider),
  ),
);

final organizationRepositoryProvider = Provider<OrganizationRepository>(
  (ref) => OrganizationRepositoryImpl(
    ref.watch(_organizationSourceProvider),
    ref.watch(apiClientProvider),
  ),
);

final communityRepositoryProvider = Provider<CommunityRepository>(
  (ref) => CommunityRepositoryImpl(
    ref.watch(_communitySourceProvider),
    ref.watch(apiClientProvider),
  ),
);

final offlineRepositoryProvider = Provider<OfflineRepository>(
  (ref) => OfflineRepositoryImpl(
    ref.watch(_offlineSourceProvider),
    ref.watch(syncEngineProvider),
  ),
);

final activityRepositoryProvider = Provider<ActivityRepository>(
  (ref) => ActivityRepositoryImpl(
    ref.watch(_activitySourceProvider),
    ref.watch(syncEngineProvider),
  ),
);

final settingsRepositoryProvider = Provider<SettingsRepository>(
  (ref) => SettingsRepositoryImpl(
    prefs: ref.watch(_prefsSourceProvider),
    local: ref.watch(_settingsSourceProvider),
    db: ref.watch(_hiveProvider),
    sync: ref.watch(syncEngineProvider),
  ),
);
