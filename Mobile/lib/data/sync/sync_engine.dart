import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';

import '../datasources/remote/api_client.dart';

/// One saved item: what the app wants PostgreSQL to hold for this person.
class RecordChange {
  const RecordChange({
    required this.collection,
    required this.id,
    required this.data,
    required this.at,
    this.deleted = false,
  });

  final String collection;
  final String id;
  final Map<String, dynamic> data;
  final DateTime at;
  final bool deleted;

  String get key => '$collection/$id';

  Map<String, dynamic> toJson() => {
    'collection': collection,
    'id': id,
    'data': data,
    'deleted': deleted,
    'at': at.toUtc().toIso8601String(),
  };

  factory RecordChange.fromJson(Map<String, dynamic> j) => RecordChange(
    collection: j['collection'] as String,
    id: j['id'] as String,
    data: Map<String, dynamic>.from(j['data'] as Map),
    deleted: j['deleted'] == true,
    at: DateTime.parse(j['at'] as String),
  );
}

/// An item as the server holds it.
class RemoteRecord {
  const RemoteRecord({
    required this.collection,
    required this.id,
    required this.data,
    required this.deleted,
    required this.updatedAt,
  });

  final String collection;
  final String id;
  final Map<String, dynamic> data;
  final bool deleted;
  final String updatedAt;

  factory RemoteRecord.fromJson(Map<String, dynamic> j) => RemoteRecord(
    collection: j['collection'] as String,
    id: j['id'] as String,
    data: Map<String, dynamic>.from((j['data'] as Map?) ?? const {}),
    deleted: j['deleted'] == true,
    updatedAt: j['updatedAt'] as String,
  );
}

class PullPage {
  const PullPage(this.records, {this.hasMore = false});
  final List<RemoteRecord> records;
  final bool hasMore;
}

class PushResult {
  const PushResult({
    this.applied = 0,
    this.stale = 0,
    this.rejected = const [],
  });
  final int applied;
  final int stale;
  final List<String> rejected;
}

/// The server side of the sync, so tests can stand in for it.
abstract class RecordsApi {
  Future<PullPage> pull({String? since, int limit = 500});
  Future<PushResult> push(List<RecordChange> changes);

  /// A call the app could not make while offline (mark a notification read...), made later.
  Future<void> call(String method, String path, Object? body);
}

class HttpRecordsApi implements RecordsApi {
  HttpRecordsApi(this._client);
  final ApiClient _client;

  @override
  Future<PullPage> pull({String? since, int limit = 500}) async {
    final data = await _client.get(
      '/me/records',
      queryParams: {'limit': '$limit', 'since': ?since},
    );
    final map = data as Map<String, dynamic>;
    return PullPage([
      for (final r in (map['records'] as List))
        RemoteRecord.fromJson(r as Map<String, dynamic>),
    ], hasMore: map['hasMore'] == true);
  }

  @override
  Future<PushResult> push(List<RecordChange> changes) async {
    final data = await _client.put(
      '/me/records',
      body: {
        'records': [for (final c in changes) c.toJson()],
      },
    );
    final map = data as Map<String, dynamic>;
    return PushResult(
      applied: (map['applied'] as num?)?.toInt() ?? 0,
      stale: (map['stale'] as num?)?.toInt() ?? 0,
      rejected: [
        for (final r in (map['rejected'] as List? ?? const []))
          '${(r as Map)['collection']}/${r['id']}: ${r['reason']}',
      ],
    );
  }

  @override
  Future<void> call(String method, String path, Object? body) async {
    switch (method) {
      case 'POST':
        await _client.post(path, body: body);
      case 'PUT':
        await _client.put(path, body: body);
      case 'PATCH':
        await _client.patch(path, body: body);
      case 'DELETE':
        await _client.delete(path);
      default:
        throw ArgumentError('Unsupported method $method');
    }
  }
}

/// Small key-value storage for the outbox and the "loaded up to here" mark.
abstract class SyncStore {
  String? read(String key);
  Future<void> write(String key, String? value);
}

class MemorySyncStore implements SyncStore {
  final Map<String, String> values = {};

  @override
  String? read(String key) => values[key];

  @override
  Future<void> write(String key, String? value) async =>
      value == null ? values.remove(key) : values[key] = value;
}

/// Puts a server item into the phone's cache. Returns true when something on the phone changed.
typedef RecordApplier = Future<bool> Function(
  RemoteRecord record,
  String userId,
);

/// PostgreSQL is the source of truth; the phone keeps a cache so the app opens at once and works offline.
///
///  * a change is saved on the phone and put in an outbox, which is sent as soon as the network allows
///    (and again after a restart, because the outbox is stored);
///  * after signing in, and whenever the app asks, everything that changed on the server is loaded and
///    written into the cache, so a new phone shows the same data as the old one.
///
/// The newest change wins. A change waiting in the outbox is never overwritten by a load.
class SyncEngine {
  SyncEngine({
    required this._api,
    required this._store,
    DateTime Function()? now,
    this.retryAfter = const Duration(seconds: 20),
    this.batchSize = 100,
    this.flushDelay = Duration.zero,
  }) : _now = now ?? DateTime.now;

  final RecordsApi _api;
  final SyncStore _store;
  final DateTime Function() _now;
  final Duration retryAfter;
  final int batchSize;

  /// How long to wait after a change before sending, so a burst of changes (a download's progress) goes out as
  /// one request. Zero sends at once.
  final Duration flushDelay;
  final Map<String, RecordApplier> _appliers = {};

  String? _userId;
  Timer? _retry;
  Timer? _debounce;
  Future<bool>? _flushing;
  Future<int>? _pulling;
  bool _again = false;

  /// Told after a load changed the cache, so the screens can show it.
  void Function()? onChanged;

  String? get userId => _userId;
  bool get isActive => _userId != null;

  /// True when changes for [userId] are being kept (the person signed in on this phone is that person).
  bool isFor(String userId) => _userId == userId;

  void register(String collection, RecordApplier applier) =>
      _appliers[collection] = applier;

  /// Starts syncing for this person (after sign-in, or when the app opens with a saved sign-in).
  void start(String userId) {
    _userId = userId;
  }

  /// Stops syncing (sign-out). What is still in the outbox stays stored for that person.
  void stop() {
    _retry?.cancel();
    _retry = null;
    _debounce?.cancel();
    _debounce = null;
    _userId = null;
  }

  String _outboxKey(String user) => 'sync.outbox.$user';
  String _callsKey(String user) => 'sync.calls.$user';
  String _cursorKey(String user) => 'sync.cursor.$user';

  Map<String, RecordChange> _readOutbox(String user) {
    final raw = _store.read(_outboxKey(user));
    if (raw == null || raw.isEmpty) return {};
    try {
      final list = jsonDecode(raw) as List;
      return {
        for (final e in list)
          RecordChange.fromJson(Map<String, dynamic>.from(e as Map))
              .key: RecordChange.fromJson(
            Map<String, dynamic>.from(e),
          ),
      };
    } on Object {
      return {};
    }
  }

  Future<void> _writeOutbox(String user, Map<String, RecordChange> outbox) =>
      _store.write(
        _outboxKey(user),
        outbox.isEmpty
            ? null
            : jsonEncode([for (final c in outbox.values) c.toJson()]),
      );

  List<Map<String, dynamic>> _readCalls(String user) {
    final raw = _store.read(_callsKey(user));
    if (raw == null || raw.isEmpty) return [];
    try {
      return [
        for (final e in jsonDecode(raw) as List)
          Map<String, dynamic>.from(e as Map),
      ];
    } on Object {
      return [];
    }
  }

  Future<void> _writeCalls(String user, List<Map<String, dynamic>> calls) =>
      _store.write(_callsKey(user), calls.isEmpty ? null : jsonEncode(calls));

  int get pendingCount {
    final user = _userId;
    return user == null
        ? 0
        : _readOutbox(user).length + _readCalls(user).length;
  }

  /// Saves an item (or its removal) for the current person and sends it soon.
  Future<void> put(
    String collection,
    String id,
    Map<String, dynamic> data, {
    bool deleted = false,
  }) async {
    final user = _userId;
    if (user == null) return;
    final outbox = _readOutbox(user);
    final key = '$collection/$id';
    var at = _now().toUtc();
    final waiting = outbox[key];
    if (waiting != null && !at.isAfter(waiting.at)) {
      at = waiting.at.add(const Duration(milliseconds: 1));
    }
    outbox[key] = RecordChange(
      collection: collection,
      id: id,
      data: data,
      at: at,
      deleted: deleted,
    );
    await _writeOutbox(user, outbox);
    _flushSoon();
  }

  void _flushSoon() {
    if (flushDelay == Duration.zero) {
      unawaited(flush());
      return;
    }
    _debounce?.cancel();
    _debounce = Timer(flushDelay, () => unawaited(flush()));
  }

  Future<void> remove(String collection, String id) =>
      put(collection, id, const {}, deleted: true);

  /// A call to the API that must happen eventually (the same call queued twice is made once).
  Future<void> call(String method, String path, {Object? body}) async {
    final user = _userId;
    if (user == null) return;
    final calls = _readCalls(user);
    final key = '$method $path';
    calls.removeWhere((c) => c['key'] == key);
    calls.add({'key': key, 'method': method, 'path': path, 'body': body});
    await _writeCalls(user, calls);
    _flushSoon();
  }

  /// Sends everything waiting. Returns true when nothing is left.
  Future<bool> flush() {
    if (_userId == null) return Future.value(true);
    final running = _flushing;
    if (running != null) {
      _again = true; // something new arrived while sending: go round once more
      return running;
    }
    final run = _flushLoop().whenComplete(() => _flushing = null);
    return _flushing = run;
  }

  Future<bool> _flushLoop() async {
    do {
      _again = false;
      final user = _userId;
      if (user == null) return true;
      try {
        await _sendOutbox(user);
        await _sendCalls(user);
      } on ApiException catch (e) {
        // offline, the server is down, or the sign-in has run out: keep everything and try again later
        debugPrint('Sync: not sent yet (${e.message})');
        _scheduleRetry();
        return false;
      }
    } while (_again);
    return pendingCount == 0;
  }

  Future<void> _sendOutbox(String user) async {
    while (true) {
      final outbox = _readOutbox(user);
      if (outbox.isEmpty) return;
      final batch = outbox.values.take(batchSize).toList();
      try {
        final result = await _api.push(batch);
        for (final r in result.rejected) {
          debugPrint('Sync: the server did not accept $r');
        }
      } on ApiException catch (e) {
        if (!e.isFinal) rethrow;
        // the server will never accept this batch as it is: drop it rather than block everything behind it
        debugPrint('Sync: dropped a batch the server refused (${e.message})');
      }
      // an item changed again while it was being sent stays for the next round
      final latest = _readOutbox(user);
      for (final sent in batch) {
        final now = latest[sent.key];
        if (now != null && now.at == sent.at) latest.remove(sent.key);
      }
      await _writeOutbox(user, latest);
    }
  }

  Future<void> _sendCalls(String user) async {
    while (true) {
      final calls = _readCalls(user);
      if (calls.isEmpty) return;
      final first = calls.first;
      try {
        await _api.call(
          first['method'] as String,
          first['path'] as String,
          first['body'],
        );
      } on ApiException catch (e) {
        if (!e.isFinal) rethrow;
        debugPrint('Sync: dropped a call the server refused (${e.message})');
      }
      final latest = _readCalls(user)
        ..removeWhere((c) => c['key'] == first['key']);
      await _writeCalls(user, latest);
    }
  }

  void _scheduleRetry() {
    _retry?.cancel();
    _retry = Timer(retryAfter, () => unawaited(flush()));
  }

  /// Loads what changed on the server since last time into the phone's cache. Returns how many items changed
  /// the cache. Throws [ApiException] when the server cannot be reached.
  Future<int> pull() {
    final running = _pulling;
    if (running != null) return running;
    return _pulling = _pull().whenComplete(() => _pulling = null);
  }

  Future<int> _pull() async {
    final user = _userId;
    if (user == null) return 0;
    var changed = 0;
    while (true) {
      final cursor = _store.read(_cursorKey(user));
      final page = await _api.pull(since: cursor);
      final waiting = _readOutbox(user);
      for (final record in page.records) {
        // the phone has a newer change waiting to be sent
        if (waiting.containsKey('${record.collection}/${record.id}')) {
          continue;
        }
        final apply = _appliers[record.collection];
        if (apply == null) continue;
        try {
          if (await apply(record, user)) changed++;
        } on Object catch (e) {
          debugPrint(
            'Sync: could not store ${record.collection}/${record.id} on this phone ($e)',
          );
        }
      }
      if (page.records.isNotEmpty) {
        await _store.write(_cursorKey(user), page.records.last.updatedAt);
      }
      if (!page.hasMore || page.records.isEmpty) break;
    }
    if (changed > 0) onChanged?.call();
    return changed;
  }

  /// Sends what is waiting, then loads what changed. The usual call after signing in and on "pull to refresh".
  Future<int> sync() async {
    await flush();
    return pull();
  }

  /// Forgets what was loaded (a different person signed in, or the cache was wiped), so the next load is complete.
  Future<void> forgetCursor() async {
    final user = _userId;
    if (user != null) await _store.write(_cursorKey(user), null);
  }
}
