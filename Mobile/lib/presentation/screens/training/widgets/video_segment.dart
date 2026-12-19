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

/// A video segment without native controls or a scrubber. Seeking is free only once completed.
class VideoSegment extends StatefulWidget {
  const VideoSegment({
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
  State<VideoSegment> createState() => _VideoSegmentState();
}

class _VideoSegmentState extends State<VideoSegment> {
  late final PlaySession _session = widget.session;
  late final VideoPlayerController _video = VideoPlayerController.networkUrl(
    widget.api.mediaUri(_session.hlsUrl),
  );
  late final PlaybackReporter _reporter;
  Timer? _timer;
  late double _high = _session.maxWatchedSec;
  late bool _completed = _session.completedBefore;
  late List<TimeRange> _watched = _session.watchedRanges;
  double _position = 0;
  double _rate = 1;
  int _ticks = 0;
  bool _playing = false;
  bool _reading = false;
  String? _error;

  double get _duration => _session.durationSec;
  bool get _free => _completed && _session.allowSeekAfterComplete;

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
          'No connection. Paused, so that nothing you watch goes uncounted.',
          type: SnackType.error,
        );
      },
    );
    _load();
  }

  Future<void> _load() async {
    try {
      await _video.initialize();
      final last = _session.lastPositionSec;
      await _seek(last >= _duration - 1 ? 0 : min(last, _high));
    } on Exception {
      if (mounted) {
        setState(
          () => _error = 'This video could not be loaded. Check your connection and open it again.',
        );
      }
    }
  }

  void _answered(PlayAnswer answer) {
    if (!mounted) return;
    setState(() {
      _completed = _completed || doneStatuses.contains(answer.status);
      _watched = answer.watchedRanges;
    });
    if (answer.notCounted) {
      _high = answer.maxWatchedSec;
      _seek(_high);
      context.showSnack(
        "That part didn't count. Back to where your viewing was verified.",
        type: SnackType.error,
      );
    } else {
      _high = max(_high, answer.maxWatchedSec);
    }
    widget.onAnswer(answer);
  }

  Future<void> _seek(double seconds) async {
    final target = seconds.clamp(0.0, _duration);
    await _video.seekTo(
      Duration(milliseconds: ((_session.startSec + target) * 1000).round()),
    );
    if (mounted) setState(() => _position = target);
  }

  Future<void> _play() async {
    if (!_video.value.isInitialized || _playing) return;
    if (_position >= _duration - 0.2) await _seek(0);
    await _video.play();
    await _video.setPlaybackSpeed(_rate);
    if (!mounted) return;
    setState(() => _playing = true);
    _timer = Timer.periodic(const Duration(milliseconds: 250), (_) => _tick());
    WakelockPlus.enable();
  }

  void _pause() {
    if (!_playing) return;
    _timer?.cancel();
    _video.pause();
    _reporter.flush();
    WakelockPlus.disable();
    if (mounted) setState(() => _playing = false);
  }

  Future<void> _tick() async {
    if (_reading) return;
    _reading = true;
    final at = await _video.position;
    _reading = false;
    if (at == null || !mounted || !_playing) return;
    final seconds = at.inMilliseconds / 1000;
    final now = (seconds - _session.startSec).clamp(0.0, _duration);
    if (!_free && now > _high + 1.5) {
      await _seek(_high);
      return;
    }
    _high = max(_high, now);
    _reporter.track(now);
    if (++_ticks % 40 == 0) _reporter.flush(); // every 10 s of playback
    setState(() => _position = now);
    if (seconds >= _session.startSec + _duration - 0.15 ||
        _video.value.isCompleted) {
      _reporter.track(_duration);
      _pause();
      setState(() => _position = _duration);
    } else if (!_video.value.isPlaying) {
      _pause(); // stopped by the system, such as a phone call
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    _reporter.close();
    _video.dispose();
    WakelockPlus.disable();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_error != null) {
      return Center(child: Text(_error!, textAlign: TextAlign.center));
    }
    final gap = _completed || _position < _duration - 0.2
        ? null
        : firstGap(_watched, _duration);
    return PlayerGuard(
      isPlaying: () => _playing,
      stop: _pause,
      resume: _play,
      requireFocus: _session.requireFocus,
      idleSec: _session.idleCheckSec,
      log: (event) => widget.api.logEvent(
        _session.segmentId,
        _session.playSessionId,
        event,
        positionSec: _position,
      ),
      child: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            GestureDetector(
              onTap: _playing ? _pause : _play,
              child: AspectRatio(
                aspectRatio: _video.value.isInitialized
                    ? _video.value.aspectRatio
                    : 16 / 9,
                child: ColoredBox(
                  color: Colors.black,
                  child: _video.value.isInitialized
                      ? VideoPlayer(_video)
                      : const Center(child: CircularProgressIndicator()),
                ),
              ),
            ),
            const SizedBox(height: 12),
            if (_free)
              Slider(
                value: _position.clamp(0.0, _duration),
                max: _duration,
                onChanged: (v) => _seek(v),
              )
            else
              WatchedBar(
                duration: _duration,
                position: _position,
                watched: _watched,
              ),
            Row(
              children: [
                IconButton.filled(
                  tooltip: _playing ? 'Pause' : 'Play',
                  icon: Icon(
                    _playing ? Icons.pause_rounded : Icons.play_arrow_rounded,
                  ),
                  onPressed: _playing ? _pause : _play,
                ),
                IconButton(
                  tooltip: 'Back 10 seconds',
                  icon: const Icon(Icons.replay_10_rounded),
                  onPressed: () => _seek(_position - 10),
                ),
                Text('${playClock(_position)} / ${playClock(_duration)}'),
                const Spacer(),
                SpeedMenu(
                  rate: _rate,
                  maxRate: _session.maxPlaybackRate,
                  onChanged: (rate) {
                    _reporter.setRate(rate);
                    if (_playing) _video.setPlaybackSpeed(rate);
                    setState(() => _rate = rate);
                  },
                ),
              ],
            ),
            if (gap != null)
              TextButton(
                onPressed: () async {
                  await _seek(gap);
                  await _play();
                },
                child: const Text("Some parts haven't counted yet. Play them"),
              ),
          ],
        ),
      ),
    );
  }
}
