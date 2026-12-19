import 'dart:async';
import 'dart:math';

import 'package:flutter/material.dart';
import 'package:video_player/video_player.dart';
import 'package:wakelock_plus/wakelock_plus.dart';

import '../../../../core/utils/snackbar_utils.dart';
import '../../../../data/datasources/remote/training_api.dart';
import '../../../../data/datasources/remote/training_models.dart';
import '../../../services/playback_reporter.dart';
import 'player_parts.dart';

/// Narrated pages: "Next" opens once this page has been heard and its transcript read to the end.
class SlideSegment extends StatefulWidget {
  const SlideSegment({
    super.key,
    required this.session,
    required this.api,
    required this.store,
    required this.onAnswer,
    required this.onElsewhere,
  });

  final PlaySession session;
  final TrainingApi api;
  final BeatStore store;
  final ValueChanged<PlayAnswer> onAnswer;
  final VoidCallback onElsewhere;

  @override
  State<SlideSegment> createState() => _SlideSegmentState();
}

class _SlideSegmentState extends State<SlideSegment> {
  late final PlaySession _session = widget.session;
  late final List<SlideMedia> _slides = _session.slides;
  late final PlaybackReporter _reporter;
  final _transcript = ScrollController();
  late final Set<int> _read = {..._session.scrolledPages};
  late Set<int> _done = {
    for (final s in _slides)
      if (_read.contains(s.page) &&
          coveredWithin(_session.watchedRanges, s.offsetSec, s.spanSec) >=
              _need(s))
        s.page,
  };
  late List<TimeRange> _watched = _session.watchedRanges;
  late double _high = _session.maxWatchedSec;
  late bool _completed = _session.completedBefore;
  late int _index;
  VideoPlayerController? _audio;
  Timer? _timer;
  double _time = 0;
  double _rate = 1;
  int _ticks = 0;
  int? _confirmAsked;
  bool _playing = false;
  bool _dwelling = false;
  bool _reading = false;

  SlideMedia get _slide => _slides[_index];
  bool get _free => _completed && _session.allowSeekAfterComplete;
  bool get _active => _playing || _dwelling;
  double _need(SlideMedia s) => s.spanSec * _session.minWatchPct / 100 - 0.25;

  /// How far into this page seeking may go.
  double get _allowed =>
      _free ? _slide.spanSec : max(0, _high - _slide.offsetSec);

  @override
  void initState() {
    super.initState();
    _reporter = PlaybackReporter(
      segmentId: _session.segmentId,
      playSessionId: _session.playSessionId,
      send: widget.api.heartbeat,
      store: widget.store,
      onAnswer: _answered,
      onElsewhere: () {
        _pause();
        widget.onElsewhere();
      },
      onBacklog: () {
        _pause();
        context.showSnack(
          'No connection. Paused, so that nothing you hear goes uncounted.',
          type: SnackType.error,
        );
      },
    );
    final last = _slides.indexWhere((s) => s.page == _session.lastSlidePage);
    final firstOpen = _slides.indexWhere((s) => !_done.contains(s.page));
    _index = last >= 0 && (firstOpen < 0 || last <= firstOpen)
        ? last
        : max(0, firstOpen);
    _openPage(_index, first: true);
  }

  Future<void> _openPage(int index, {bool first = false}) async {
    _pause();
    final old = _audio;
    _audio = null;
    _index = index;
    _time = 0;
    _confirmAsked = null;
    if (mounted && !first) setState(() {});
    unawaited(old?.dispose());

    final slide = _slide;
    _reporter
      ..restart(slide.offsetSec)
      ..setPage(slide.page, scrolledToEnd: _read.contains(slide.page));
    _checkReadSoon();

    final audio = VideoPlayerController.networkUrl(
      widget.api.mediaUri(slide.audioUrl),
    );
    try {
      await audio.initialize();
    } on Exception {
      if (mounted) {
        context.showSnack(
          'The narration could not be loaded.',
          type: SnackType.error,
        );
      }
    }
    if (!mounted || index != _index) {
      unawaited(audio.dispose());
      return;
    }
    final resume = _session.lastSlidePage == slide.page
        ? _session.lastPositionSec - slide.offsetSec
        : 0.0;
    if (resume > 1 && resume < slide.audioDurationSec - 1) {
      await audio.seekTo(Duration(milliseconds: (resume * 1000).round()));
    }
    if (mounted) setState(() => _audio = audio);
  }

  void _checkReadSoon() =>
      WidgetsBinding.instance.addPostFrameCallback((_) => _checkRead());

  void _checkRead() {
    if (!mounted || !_transcript.hasClients) return;
    final position = _transcript.position;
    final lifecycle = WidgetsBinding.instance.lifecycleState;
    if (position.maxScrollExtent - position.pixels > 4 ||
        (lifecycle != null && lifecycle != AppLifecycleState.resumed)) {
      return;
    }
    final page = _slide.page;
    if (!_read.add(page)) return;
    _reporter
      ..setPage(page, scrolledToEnd: true)
      ..flush(pageState: true);
    setState(() {});
  }

  void _answered(PlayAnswer answer) {
    if (!mounted) return;
    setState(() {
      _completed = _completed || doneStatuses.contains(answer.status);
      _watched = answer.watchedRanges;
      _done = answer.completePages ?? _done;
    });
    if (answer.notCounted) {
      _high = answer.maxWatchedSec;
      final inSlide = max(0.0, _high - _slide.offsetSec);
      _audio?.seekTo(Duration(milliseconds: (inSlide * 1000).round()));
      setState(() => _time = inSlide);
      _reporter.restart(_slide.offsetSec + inSlide);
      context.showSnack(
        "That part didn't count. Back to where your listening was verified.",
        type: SnackType.error,
      );
    } else {
      _high = max(_high, answer.maxWatchedSec);
    }
    widget.onAnswer(answer);
  }

  Future<void> _play() async {
    final audio = _audio;
    if (audio == null || _active) return;
    if (audio.value.isCompleted && _time < _slide.spanSec - 0.1) {
      _dwelling = true;
    } else {
      if (audio.value.isCompleted) await audio.seekTo(Duration.zero);
      await audio.play();
      await audio.setPlaybackSpeed(_rate);
      _playing = true;
    }
    if (!mounted) return;
    setState(() {});
    _timer?.cancel();
    _timer = Timer.periodic(const Duration(milliseconds: 250), (_) => _tick());
    WakelockPlus.enable();
  }

  void _pause() {
    if (!_active) return;
    _timer?.cancel();
    _audio?.pause();
    _playing = false;
    _dwelling = false;
    _reporter.flush();
    WakelockPlus.disable();
    if (mounted) setState(() {});
  }

  void _follow(double seconds) {
    _time = min(_slide.spanSec, seconds);
    final position = _slide.offsetSec + _time;
    _high = max(_high, position);
    _reporter.track(position);
    final page = _slide.page;
    // ask the server to confirm as soon as this page looks finished
    if (_confirmAsked != page &&
        !_done.contains(page) &&
        _read.contains(page) &&
        _time >= _need(_slide)) {
      _confirmAsked = page;
      _reporter.flush();
    } else if (++_ticks % 40 == 0) {
      _reporter.flush(); // every 10 s of playback
    }
  }

  Future<void> _tick() async {
    // a trainer's minimum time beyond the narration passes on this page, while it is in view
    if (_dwelling) {
      setState(() => _follow(_time + 0.25));
      if (_time >= _slide.spanSec) _pause();
      return;
    }
    final audio = _audio;
    if (audio == null || !_playing || _reading) return;
    _reading = true;
    final at = await audio.position;
    _reading = false;
    if (at == null || !mounted || !_playing || audio != _audio) return;
    final seconds = at.inMilliseconds / 1000;
    if (!_free && seconds > _allowed + 1.5) {
      await audio.seekTo(Duration(milliseconds: (_allowed * 1000).round()));
      return;
    }
    if (audio.value.isCompleted) {
      setState(() => _follow(_slide.audioDurationSec));
      if (_slide.spanSec > _slide.audioDurationSec + 0.1) {
        _playing = false;
        _dwelling = true;
      } else {
        _pause();
      }
    } else if (!audio.value.isPlaying) {
      _pause();
    } else {
      setState(() => _follow(seconds));
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    _reporter.close();
    _audio?.dispose();
    _transcript.dispose();
    WakelockPlus.disable();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final slide = _slide;
    final ready = _done.contains(slide.page) || _free;
    final heard = slide.spanSec <= 0
        ? 100
        : min(
            100,
            (coveredWithin(_watched, slide.offsetSec, slide.spanSec) /
                    slide.spanSec *
                    100)
                .round(),
          );
    final theme = Theme.of(context);

    return PlayerGuard(
      isPlaying: () => _active,
      stop: _pause,
      resume: _play,
      requireFocus: _session.requireFocus,
      idleSec: _session.idleCheckSec,
      log: (event) => widget.api.logEvent(
        _session.segmentId,
        _session.playSessionId,
        event,
        positionSec: slide.offsetSec + _time,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Expanded(
            flex: 3,
            child: InteractiveViewer(
              child: Image.network(
                widget.api.mediaUri(slide.imageUrl).toString(),
                fit: BoxFit.contain,
                semanticLabel: 'Page ${slide.page}',
                errorBuilder: (_, _, _) =>
                    const Center(child: Text('This page could not be loaded.')),
              ),
            ),
          ),
          const SizedBox(height: 8),
          Expanded(
            flex: 2,
            child: DecoratedBox(
              decoration: BoxDecoration(
                border: Border.all(color: theme.dividerColor),
                borderRadius: BorderRadius.circular(8),
              ),
              child: NotificationListener<ScrollMetricsNotification>(
                onNotification: (_) {
                  _checkReadSoon();
                  return false;
                },
                child: NotificationListener<ScrollEndNotification>(
                  onNotification: (_) {
                    _checkReadSoon();
                    return false;
                  },
                  child: Scrollbar(
                    controller: _transcript,
                    child: SingleChildScrollView(
                      key: ValueKey(slide.page),
                      controller: _transcript,
                      padding: const EdgeInsets.all(12),
                      child: Text(slide.transcript),
                    ),
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(height: 8),
          WatchedBar(
            duration: slide.spanSec,
            position: _time,
            offset: slide.offsetSec,
            watched: _watched,
          ),
          Row(
            children: [
              IconButton.filled(
                tooltip: _active ? 'Pause' : 'Play',
                icon: Icon(
                  _active ? Icons.pause_rounded : Icons.play_arrow_rounded,
                ),
                onPressed: _active ? _pause : _play,
              ),
              IconButton(
                tooltip: 'Back 5 seconds',
                icon: const Icon(Icons.replay_5_rounded),
                onPressed: () {
                  final target = max(0.0, _time - 5);
                  _audio?.seekTo(
                    Duration(milliseconds: (target * 1000).round()),
                  );
                  setState(() => _time = target);
                },
              ),
              Text('${playClock(_time)} / ${playClock(slide.spanSec)}'),
              const Spacer(),
              SpeedMenu(
                rate: _rate,
                maxRate: _session.maxPlaybackRate,
                onChanged: (rate) {
                  _reporter.setRate(rate);
                  if (_playing) _audio?.setPlaybackSpeed(rate);
                  setState(() => _rate = rate);
                },
              ),
            ],
          ),
          Text(
            'Page ${_index + 1} of ${_slides.length} · '
            '${ready ? 'done' : '$heard% heard (need ${_session.minWatchPct.round()}%)${_read.contains(slide.page) ? '' : ' · read to the end'}'}',
            textAlign: TextAlign.center,
            style: theme.textTheme.bodySmall,
          ),
          Row(
            children: [
              OutlinedButton(
                onPressed: _index == 0 ? null : () => _openPage(_index - 1),
                child: const Text('Previous'),
              ),
              const Spacer(),
              FilledButton.icon(
                onPressed: ready && _index < _slides.length - 1
                    ? () => _openPage(_index + 1)
                    : null,
                icon: Icon(
                  ready ? Icons.chevron_right_rounded : Icons.lock_rounded,
                ),
                label: const Text('Next slide'),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
