import 'dart:convert';
import 'dart:math';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:path/path.dart' as p;
import 'package:sqflite_sqlcipher/sqflite.dart';

import '../remote/training_models.dart';

/// One stretch of a segment that was played while the phone was offline (§8.5).
///
/// Time is kept as whole milliseconds, and the device's monotonic clock stamps the start and end,
/// because the user can change the wall clock but not the monotonic one. The server credits a
/// stretch only as fast as its own duration, so offline watching can never run faster than 1x.
class OfflineStretch {
  const OfflineStretch({
    required this.segmentId,
    required this.session,
    required this.seq,
    required this.startMs,
    required this.endMs,
    required this.rateMilli,
    required this.monoStartMs,
    required this.monoEndMs,
    this.slidePage,
    this.scrolledToEnd = false,
  });

  final String segmentId;

  /// One run of the player; the monotonic clock only compares inside it.
  final String session;
  final int seq;
  final int startMs;
  final int endMs;

  /// Playback rate times 1000, so 1x is 1000 and both ends sign the same text.
  final int rateMilli;
  final int monoStartMs;
  final int monoEndMs;
  final int? slidePage;
  final bool scrolledToEnd;

  Json toJson() => {
    'segmentId': segmentId,
    'session': session,
    'seq': seq,
    'startMs': startMs,
    'endMs': endMs,
    'rateMilli': rateMilli,
    'monoStartMs': monoStartMs,
    'monoEndMs': monoEndMs,
    'slidePage': ?slidePage,
    if (slidePage != null) 'scrolledToEnd': scrolledToEnd,
  };

  /// The line that is signed. It must match the server's `canonicalBatch` character for character.
  String get canonical => [
    segmentId,
    session,
    seq,
    startMs,
    endMs,
    rateMilli,
    monoStartMs,
    monoEndMs,
    slidePage ?? 0,
    scrolledToEnd ? 1 : 0,
  ].join('|');
}

/// The key the server gave this phone, which signs every batch it sends.
class OfflineDevice {
  const OfflineDevice(this.deviceId, this.secret);
  final String deviceId;
  final String secret;
}

/// Stretches that were handed to the server in one request. A retry sends the very same batch,
/// under the same id, so a lost reply can never credit anything twice.
class OfflineBatch {
  const OfflineBatch(this.id, this.stretches);
  final String id;
  final List<OfflineStretch> stretches;
}

abstract class OfflineWatchStore {
  Future<OfflineDevice?> device();
  Future<void> saveDevice(OfflineDevice device);

  /// The number for the next stretch; it only ever goes up.
  Future<int> nextSeq();
  Future<void> add(OfflineStretch stretch);
  Future<int> pendingCount();

  /// The batch already in flight, or a new one from up to [max] waiting stretches (null if none).
  Future<OfflineBatch?> nextBatch(int max, String Function() newId);

  /// The server has the batch: forget it.
  Future<void> complete(String batchId);
}

/// Kept in memory: for tests, and for platforms with no encrypted database.
class MemoryOfflineWatchStore implements OfflineWatchStore {
  OfflineDevice? _device;
  int _seq = 0;
  final List<(OfflineStretch, String?)> _rows = [];

  @override
  Future<OfflineDevice?> device() async => _device;

  @override
  Future<void> saveDevice(OfflineDevice device) async => _device = device;

  @override
  Future<int> nextSeq() async => ++_seq;

  @override
  Future<void> add(OfflineStretch stretch) async => _rows.add((stretch, null));

  @override
  Future<int> pendingCount() async => _rows.length;

  @override
  Future<OfflineBatch?> nextBatch(int max, String Function() newId) async {
    final open = _rows.where((r) => r.$2 != null).toList();
    if (open.isNotEmpty) {
      final id = open.first.$2!;
      return OfflineBatch(id, [
        for (final r in _rows)
          if (r.$2 == id) r.$1,
      ]);
    }
    if (_rows.isEmpty) return null;
    final id = newId();
    final taken = _rows.length < max ? _rows.length : max;
    for (var i = 0; i < taken; i++) {
      _rows[i] = (_rows[i].$1, id);
    }
    return OfflineBatch(id, [for (var i = 0; i < taken; i++) _rows[i].$1]);
  }

  @override
  Future<void> complete(String batchId) async =>
      _rows.removeWhere((r) => r.$2 == batchId);
}

/// The phone's own record, in a SQLCipher database whose key lives in the platform's secure
/// storage (Keychain / Keystore). The file is unreadable without it, so a learner cannot open it
/// and edit what they watched.
class SqlCipherOfflineWatchStore implements OfflineWatchStore {
  SqlCipherOfflineWatchStore({
    FlutterSecureStorage? storage,
    this.fileName = 'offline_watch.db',
  }) : _storage = storage ?? const FlutterSecureStorage();

  final FlutterSecureStorage _storage;
  final String fileName;
  Database? _db;
  static const _keyName = 'offline_watch_db_key';

  /// A random 256-bit key, made once per install.
  Future<String> _key() async {
    final existing = await _storage.read(key: _keyName);
    if (existing != null) return existing;
    final random = Random.secure();
    final key = base64UrlEncode([
      for (var i = 0; i < 32; i++) random.nextInt(256),
    ]);
    await _storage.write(key: _keyName, value: key);
    return key;
  }

  Future<Database> _open() async => _db ??= await openDatabase(
    p.join(await getDatabasesPath(), fileName),
    password: await _key(),
    version: 1,
    onCreate: (db, _) async {
      await db.execute(
        'CREATE TABLE stretches ('
        ' id INTEGER PRIMARY KEY AUTOINCREMENT,'
        ' batch_id TEXT,'
        ' body TEXT NOT NULL)',
      );
      await db.execute(
        'CREATE TABLE meta (name TEXT PRIMARY KEY, value TEXT NOT NULL)',
      );
    },
  );

  Future<String?> _meta(Database db, String name) async {
    final rows = await db.query('meta', where: 'name = ?', whereArgs: [name]);
    return rows.isEmpty ? null : rows.first['value'] as String;
  }

  Future<void> _setMeta(DatabaseExecutor db, String name, String value) =>
      db.insert('meta', {
        'name': name,
        'value': value,
      }, conflictAlgorithm: ConflictAlgorithm.replace);

  OfflineStretch _fromRow(Map<String, Object?> row) {
    final j = jsonDecode(row['body'] as String) as Json;
    return OfflineStretch(
      segmentId: j['segmentId'] as String,
      session: j['session'] as String,
      seq: j['seq'] as int,
      startMs: j['startMs'] as int,
      endMs: j['endMs'] as int,
      rateMilli: j['rateMilli'] as int,
      monoStartMs: j['monoStartMs'] as int,
      monoEndMs: j['monoEndMs'] as int,
      slidePage: j['slidePage'] as int?,
      scrolledToEnd: j['scrolledToEnd'] as bool? ?? false,
    );
  }

  @override
  Future<OfflineDevice?> device() async {
    final db = await _open();
    final id = await _meta(db, 'device_id');
    final secret = await _meta(db, 'device_secret');
    return id == null || secret == null ? null : OfflineDevice(id, secret);
  }

  @override
  Future<void> saveDevice(OfflineDevice device) async {
    final db = await _open();
    await db.transaction((txn) async {
      await _setMeta(txn, 'device_id', device.deviceId);
      await _setMeta(txn, 'device_secret', device.secret);
    });
  }

  @override
  Future<int> nextSeq() async {
    final db = await _open();
    return db.transaction((txn) async {
      final rows = await txn.query(
        'meta',
        where: 'name = ?',
        whereArgs: ['seq'],
      );
      final next =
          (rows.isEmpty ? 0 : int.parse(rows.first['value'] as String)) + 1;
      await _setMeta(txn, 'seq', '$next');
      return next;
    });
  }

  @override
  Future<void> add(OfflineStretch stretch) async {
    final db = await _open();
    await db.insert('stretches', {'body': jsonEncode(stretch.toJson())});
  }

  @override
  Future<int> pendingCount() async {
    final db = await _open();
    return Sqflite.firstIntValue(
          await db.rawQuery('SELECT COUNT(*) FROM stretches'),
        ) ??
        0;
  }

  @override
  Future<OfflineBatch?> nextBatch(int max, String Function() newId) async {
    final db = await _open();
    return db.transaction((txn) async {
      final open = await txn.query(
        'stretches',
        where: 'batch_id IS NOT NULL',
        orderBy: 'id',
        limit: 1,
      );
      var id = open.isEmpty ? null : open.first['batch_id'] as String;
      if (id == null) {
        final waiting = await txn.query('stretches', orderBy: 'id', limit: max);
        if (waiting.isEmpty) return null;
        id = newId();
        final ids = [for (final r in waiting) r['id'] as int];
        await txn.update(
          'stretches',
          {'batch_id': id},
          where: 'id IN (${List.filled(ids.length, '?').join(',')})',
          whereArgs: ids,
        );
      }
      final rows = await txn.query(
        'stretches',
        where: 'batch_id = ?',
        whereArgs: [id],
        orderBy: 'id',
      );
      return OfflineBatch(id, [for (final r in rows) _fromRow(r)]);
    });
  }

  @override
  Future<void> complete(String batchId) async {
    final db = await _open();
    await db.delete('stretches', where: 'batch_id = ?', whereArgs: [batchId]);
  }
}
