import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../data/datasources/local/offline_watch_store.dart';
import '../../data/datasources/remote/training_api.dart';
import '../../data/datasources/remote/training_models.dart';
import '../services/offline_watch.dart';
import '../services/playback_reporter.dart';
import 'repository_providers.dart';

/// The server session is a credential, so it lives in the platform's secure storage.
class SecureSessionStore implements SessionStore {
  static const _key = 'training_session';
  static const _storage = FlutterSecureStorage();

  @override
  Future<String?> read() => _storage.read(key: _key);

  @override
  Future<void> write(String? token) => token == null
      ? _storage.delete(key: _key)
      : _storage.write(key: _key, value: token);
}

class PrefsBeatStore implements BeatStore {
  PrefsBeatStore(this._prefs);

  final SharedPreferences _prefs;

  String _key(String segmentId) => 'training.beats.$segmentId';

  @override
  Future<List<Json>> read(String segmentId) async {
    final raw = _prefs.getString(_key(segmentId));
    if (raw == null) return [];
    return [for (final beat in jsonDecode(raw) as List) beat as Json];
  }

  @override
  Future<void> write(String segmentId, List<Json> beats) async {
    if (beats.isEmpty) {
      await _prefs.remove(_key(segmentId));
    } else {
      await _prefs.setString(_key(segmentId), jsonEncode(beats));
    }
  }
}

/// Training uses the app's own sign-in: one account, one session, one address.
final trainingApiProvider = Provider<TrainingApi>(
  (ref) => TrainingApi.shared(ref.watch(apiClientProvider)),
);

final beatStoreProvider = Provider<BeatStore>(
  (ref) => PrefsBeatStore(ref.watch(sharedPreferencesProvider)),
);

/// What was watched without a connection (§8.5). The encrypted database needs a phone; elsewhere
/// the record lives in memory only.
final offlineWatchStoreProvider = Provider<OfflineWatchStore>((ref) {
  final phone =
      !kIsWeb &&
      (defaultTargetPlatform == TargetPlatform.android ||
          defaultTargetPlatform == TargetPlatform.iOS);
  return phone ? SqlCipherOfflineWatchStore() : MemoryOfflineWatchStore();
});

final offlineSyncProvider = Provider<OfflineSync>(
  (ref) => OfflineSync(
    store: ref.watch(offlineWatchStoreProvider),
    api: ref.watch(trainingApiProvider),
  ),
);

/// null = not signed in to the training server.
final trainingDashboardProvider =
    FutureProvider.autoDispose<TrainingDashboard?>((ref) async {
      final api = ref.watch(trainingApiProvider);
      if (!await api.isSignedIn) return null;
      // back online and signed in: hand over anything watched offline; the server judges it
      unawaited(
        ref
            .read(offlineSyncProvider)
            .flush()
            .then((_) {}, onError: (Object _) {}),
      );
      try {
        return await api.dashboard();
      } on TrainingException catch (e) {
        if (e.status == 401) return null;
        rethrow;
      }
    });

final courseOutlineProvider = FutureProvider.autoDispose
    .family<CourseOutline, String>(
      (ref, courseId) => ref.watch(trainingApiProvider).course(courseId),
    );
