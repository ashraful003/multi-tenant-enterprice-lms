import 'dart:async';
import 'dart:math';

import '../../data/datasources/remote/training_api.dart';
import '../../data/datasources/remote/training_models.dart';

/// Where reports wait while there is no connection.
abstract class BeatStore {
  Future<List<Json>> read(String segmentId);
  Future<void> write(String segmentId, List<Json> beats);
}

typedef SendBeat = Future<PlayAnswer> Function(String segmentId, Json beat);

/// Turns the playhead into reports: one stretch at a time, sent in order with its own number,
/// kept until the server has it. The server alone decides what counts.
class PlaybackReporter {
  PlaybackReporter({
    required this.segmentId,
    required this.playSessionId,
    required this.send,
    required this.store,
    this.onAnswer,
    this.onElsewhere,
    this.onBacklog,
    this.retryAfter = const Duration(seconds: 5),
  });

  final String segmentId;
  final String playSessionId;
  final SendBeat send;
  final BeatStore store;
  final void Function(PlayAnswer answer)? onAnswer;
  final void Function()? onElsewhere;

  /// More is waiting than the server will credit at once, so playback should stop.
  final void Function()? onBacklog;
  final Duration retryAfter;

  static const maxWaitingSec = 100.0;

  final List<Json> _queue = [];
  double? _from;
  double? _to;
  int _seq = 0;
  double _rate = 1;
  int? _page;
  bool _scrolled = false;
  bool _closed = false;
  Timer? _retry;
  Future<void>? _pumping;

  /// Sends what an earlier visit could not, before a new play session replaces its own.
  static Future<void> sendKept(
    String segmentId,
    SendBeat send,
    BeatStore store,
  ) async {
    for (final beat in await store.read(segmentId)) {
      try {
        await send(segmentId, beat);
      } on TrainingException catch (e) {
        if (e.retryable) return;
      }
    }
    await store.write(segmentId, const []);
  }

  /// Follows the playhead; a jump closes the stretch that was playing and starts another.
  void track(double position) {
    final to = _to;
    if (to != null && position >= to - 0.3 && position - to <= 1.5) {
      _to = max(to, position);
      return;
    }
    restart(position);
  }

  /// Closes the current stretch and starts again at [position] (a seek or a new slide).
  void restart(double position) {
    flush();
    _from = position;
    _to = position;
  }

  void setRate(double rate) {
    flush();
    _rate = rate;
  }

  void setPage(int page, {required bool scrolledToEnd}) {
    _page = page;
    _scrolled = scrolledToEnd;
  }

  /// Reports what has played since the last report. [pageState] sends the page even if nothing played.
  void flush({bool visible = true, bool pageState = false}) {
    final from = _from;
    final to = _to;
    if (from == null || to == null || (to - from < 0.05 && !pageState)) return;
    _queue.add({
      'playSessionId': playSessionId,
      'seq': ++_seq,
      'rangeStart': _round(from),
      'rangeEnd': _round(to),
      'playbackRate': _rate,
      'isTabVisible': visible,
      'slidePage': ?_page,
      if (_page != null) 'scrolledToEnd': _scrolled,
    });
    _from = to;
    unawaited(store.write(segmentId, List.of(_queue)));
    unawaited(pump());
  }

  Future<void> pump() =>
      _pumping ??= _drain().whenComplete(() => _pumping = null);

  Future<void> _drain() async {
    _retry?.cancel();
    while (_queue.isNotEmpty) {
      try {
        final answer = await send(segmentId, _queue.first);
        _queue.removeAt(0);
        if (!_closed) onAnswer?.call(answer);
      } on TrainingException catch (e) {
        if (e.retryable) {
          if (!_closed) {
            _retry = Timer(retryAfter, () => unawaited(pump()));
            final waiting = _queue.fold<double>(
              0,
              (sum, b) =>
                  sum + (b['rangeEnd'] as double) - (b['rangeStart'] as double),
            );
            if (waiting > maxWaitingSec) onBacklog?.call();
          }
          break;
        }
        _queue.removeAt(0);
        if (e.code == 'PLAYBACK_ACTIVE_ELSEWHERE') {
          _queue.clear();
          if (!_closed) onElsewhere?.call();
        }
      }
    }
    await store.write(segmentId, List.of(_queue));
  }

  void close() {
    flush();
    _closed = true;
    _retry?.cancel();
  }

  static double _round(double v) => (v * 100).roundToDouble() / 100;
}

/// Seconds of [from]..[from]+[length] that [ranges] cover.
double coveredWithin(List<TimeRange> ranges, double from, double length) =>
    ranges.fold(
      0,
      (sum, r) => sum + max(0, min(r.$2, from + length) - max(r.$1, from)),
    );

/// The first spot not yet counted, or null when the whole timeline is covered.
double? firstGap(List<TimeRange> ranges, double duration) {
  var end = 0.0;
  for (final (from, to) in ranges) {
    if (from > end + 1) break;
    end = max(end, to);
  }
  return end < duration - 1 ? end : null;
}
