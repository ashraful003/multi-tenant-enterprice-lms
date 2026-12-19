import 'dart:async';
import 'dart:convert';
import 'dart:math';

import 'package:crypto/crypto.dart';

import '../../data/datasources/local/offline_watch_store.dart';
import '../../data/datasources/remote/training_api.dart';

/// The exact text that is signed: the same as the server's `canonicalBatch`, whole numbers only.
String canonicalBatch(
  String deviceId,
  String batchId,
  List<OfflineStretch> stretches,
) => ['v1', deviceId, batchId, ...stretches.map((s) => s.canonical)].join('\n');

/// HMAC-SHA256 of a batch with the key the server gave this phone, in lower-case hex.
String signBatch(
  String secret,
  String deviceId,
  String batchId,
  List<OfflineStretch> stretches,
) => Hmac(
  sha256,
  utf8.encode(secret),
).convert(utf8.encode(canonicalBatch(deviceId, batchId, stretches))).toString();

String _randomId() {
  final random = Random.secure();
  final bytes = [for (var i = 0; i < 16; i++) random.nextInt(256)];
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  final hex = bytes.map((b) => b.toRadixString(16).padLeft(2, '0')).join();
  return '${hex.substring(0, 8)}-${hex.substring(8, 12)}-'
      '${hex.substring(12, 16)}-${hex.substring(16, 20)}-${hex.substring(20)}';
}

/// Writes down what is played while the phone has no connection, stamped with the monotonic clock.
///
/// One recorder is one run of the player on one segment. Dart's [Stopwatch] counts monotonic time,
/// so changing the phone's date or time cannot make a stretch look longer than it was played.
class OfflineRecorder {
  OfflineRecorder({
    required this.store,
    required this.segmentId,
    Stopwatch? clock,
    String? session,
    this.maxStretch = const Duration(seconds: 10),
  }) : clock = clock ?? (Stopwatch()..start()),
       session = session ?? _randomId();

  final OfflineWatchStore store;
  final String segmentId;
  final Stopwatch clock;
  final String session;

  /// A stretch is closed once it is this long, so little is lost if the app is killed.
  final Duration maxStretch;

  double? _from;
  double? _to;
  int _monoStart = 0;
  int _monoEnd = 0;
  double _rate = 1;
  int? _page;
  bool _scrolled = false;
  Future<void> _writing = Future.value();

  /// Follows the playhead; a jump closes the stretch that was playing and starts another.
  void track(
    double positionSec, {
    double rate = 1,
    int? slidePage,
    bool scrolledToEnd = false,
  }) {
    _page = slidePage ?? _page;
    _scrolled = scrolledToEnd || _scrolled;
    final to = _to;
    final continuous =
        to != null &&
        rate == _rate &&
        positionSec >= to - 0.3 &&
        positionSec - to <= 1.5;
    if (!continuous) {
      flush();
      _rate = rate;
      _from = positionSec;
      _to = positionSec;
      _monoStart = clock.elapsedMilliseconds;
      _monoEnd = _monoStart;
      return;
    }
    _to = max(to, positionSec);
    _monoEnd = clock.elapsedMilliseconds;
    if (_monoEnd - _monoStart >= maxStretch.inMilliseconds) {
      final end = _to!;
      flush();
      _from = end;
      _to = end;
      _monoStart = _monoEnd;
    }
  }

  /// Closes the stretch (a pause, a seek, leaving the screen or the app going to the background).
  void flush() {
    final from = _from;
    final to = _to;
    if (from == null || to == null) return;
    _from = _to = null;
    final monoMs = _monoEnd - _monoStart;
    final startMs = (from * 1000).round();
    // never claim more media than the clock allows: position and clock can drift a little apart
    final endMs = min((to * 1000).round(), startMs + (monoMs * _rate).floor());
    if (monoMs <= 0 || endMs <= startMs) return;
    final stretch = (
      start: startMs,
      end: endMs,
      rate: (_rate * 1000).round(),
      monoStart: _monoStart,
      monoEnd: _monoEnd,
      page: _page,
      scrolled: _scrolled,
    );
    _writing = _writing.then((_) async {
      await store.add(
        OfflineStretch(
          segmentId: segmentId,
          session: session,
          seq: await store.nextSeq(),
          startMs: stretch.start,
          endMs: stretch.end,
          rateMilli: stretch.rate,
          monoStartMs: stretch.monoStart,
          monoEndMs: stretch.monoEnd,
          slidePage: stretch.page,
          scrolledToEnd: stretch.scrolled,
        ),
      );
    });
  }

  /// Completes when everything closed so far is in the store.
  Future<void> close() {
    flush();
    return _writing;
  }
}

class OfflineSyncReport {
  const OfflineSyncReport({
    this.batches = 0,
    this.accepted = 0,
    this.rejected = 0,
    this.creditedSec = 0,
    this.dropped = 0,
    this.error,
  });

  final int batches;
  final int accepted;
  final int rejected;
  final double creditedSec;

  /// Batches the server refused as malformed, discarded so they cannot block the ones behind.
  final int dropped;

  /// Why sending stopped early (no connection, signed out); the rest stays stored for next time.
  final String? error;
}

/// Hands stored offline watching to the server, signed, in batches. Safe to call any time.
class OfflineSync {
  OfflineSync({
    required this.store,
    required this.api,
    this.maxBatch = 200,
    String Function()? newId,
    String Function()? newDeviceId,
  }) : _newId = newId ?? _randomId,
       _newDeviceId = newDeviceId ?? (() => 'phone-${_randomId()}');

  final OfflineWatchStore store;
  final TrainingApi api;
  final int maxBatch;
  final String Function() _newId;
  final String Function() _newDeviceId;
  Future<OfflineSyncReport>? _running;

  Future<OfflineDevice> _register() async {
    final deviceId = (await store.device())?.deviceId ?? _newDeviceId();
    final secret = await api.registerOfflineDevice(deviceId);
    final device = OfflineDevice(deviceId, secret);
    await store.saveDevice(device);
    return device;
  }

  /// Sends everything waiting. A second call while one is running joins it.
  Future<OfflineSyncReport> flush() =>
      _running ??= _flush().whenComplete(() => _running = null);

  Future<OfflineSyncReport> _flush() async {
    var report = const OfflineSyncReport();
    var reRegistered = false;
    var device = await store.device();
    try {
      for (var round = 0; round < 50; round++) {
        final batch = await store.nextBatch(maxBatch, _newId);
        if (batch == null) break;
        device ??= await _register();
        try {
          final reply = await api.syncOffline(
            deviceId: device.deviceId,
            batchId: batch.id,
            entries: [for (final s in batch.stretches) s.toJson()],
            signature: signBatch(
              device.secret,
              device.deviceId,
              batch.id,
              batch.stretches,
            ),
          );
          await store.complete(batch.id);
          report = OfflineSyncReport(
            batches: report.batches + 1,
            accepted: report.accepted + reply.accepted,
            rejected: report.rejected + reply.rejected,
            creditedSec: report.creditedSec + reply.creditedSec,
            dropped: report.dropped,
          );
        } on TrainingException catch (e) {
          final lostKey =
              e.code == 'OFFLINE_DEVICE_UNKNOWN' ||
              e.code == 'OFFLINE_SIGNATURE_INVALID';
          if (lostKey && !reRegistered) {
            // the server forgot this phone or changed its key: ask for a new one and try again
            device = await _register();
            reRegistered = true;
            round--;
            continue;
          }
          if (e.retryable || lostKey) {
            return _stopped(report, e.message);
          }
          // refused as malformed: drop it, or it would block everything behind it
          await store.complete(batch.id);
          report = OfflineSyncReport(
            batches: report.batches,
            accepted: report.accepted,
            rejected: report.rejected,
            creditedSec: report.creditedSec,
            dropped: report.dropped + 1,
          );
        }
      }
    } on TrainingException catch (e) {
      return _stopped(report, e.message);
    }
    return report;
  }

  OfflineSyncReport _stopped(OfflineSyncReport so, String why) =>
      OfflineSyncReport(
        batches: so.batches,
        accepted: so.accepted,
        rejected: so.rejected,
        creditedSec: so.creditedSec,
        dropped: so.dropped,
        error: why,
      );
}
