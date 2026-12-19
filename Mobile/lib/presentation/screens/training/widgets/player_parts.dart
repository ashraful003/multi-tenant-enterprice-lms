import 'dart:async';

import 'package:flutter/material.dart';

import '../../../../data/datasources/remote/training_models.dart';

String playClock(double seconds) =>
    '${seconds ~/ 60}:${(seconds % 60).floor().toString().padLeft(2, '0')}';

/// Stops playback the moment the app is no longer in front, and asks now and then whether
/// anyone is still there. Playback only goes on when the learner says so.
class PlayerGuard extends StatefulWidget {
  const PlayerGuard({
    super.key,
    required this.isPlaying,
    required this.stop,
    required this.resume,
    required this.log,
    required this.requireFocus,
    required this.idleSec,
    required this.child,
  });

  final bool Function() isPlaying;
  final VoidCallback stop;
  final VoidCallback resume;
  final void Function(String event) log;
  final bool requireFocus;
  final int? idleSec;
  final Widget child;

  @override
  State<PlayerGuard> createState() => _PlayerGuardState();
}

class _PlayerGuardState extends State<PlayerGuard> with WidgetsBindingObserver {
  DateTime _touched = DateTime.now();
  Timer? _timer;
  bool _asking = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _timer = Timer.periodic(const Duration(seconds: 1), (_) {
      final idle = widget.idleSec;
      if (!widget.isPlaying()) {
        _touched = DateTime.now();
      } else if (idle != null &&
          DateTime.now().difference(_touched).inSeconds > idle) {
        _hold(lostFocus: false);
      }
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed &&
        widget.requireFocus &&
        widget.isPlaying()) {
      _hold(lostFocus: true);
    }
  }

  Future<void> _hold({required bool lostFocus}) async {
    widget.stop();
    widget.log(lostFocus ? 'PAUSE_FOCUS_LOST' : 'IDLE_CHECK_PROMPTED');
    if (_asking || !mounted) return;
    _asking = true;
    final go = await showDialog<bool>(
      context: context,
      barrierDismissible: false,
      builder: (dialog) => AlertDialog(
        title: Text(
          lostFocus ? 'Paused: you left the app' : 'Are you still watching?',
        ),
        content: Text(
          lostFocus
              ? 'Time only counts while this screen is in front of you.'
              : 'Nothing has been touched for a while, so playback stopped.',
        ),
        actions: [
          FilledButton(
            onPressed: () => Navigator.of(dialog).pop(true),
            child: Text(lostFocus ? 'Resume' : "I'm still watching"),
          ),
        ],
      ),
    );
    _asking = false;
    _touched = DateTime.now();
    if (go != true || !mounted) return;
    if (!lostFocus) widget.log('IDLE_CHECK_CONFIRMED');
    widget.resume();
  }

  @override
  Widget build(BuildContext context) => Listener(
    behavior: HitTestBehavior.translucent,
    onPointerDown: (_) => _touched = DateTime.now(),
    child: widget.child,
  );
}

/// Shows what has counted. It cannot be dragged: there is no skipping ahead.
class WatchedBar extends StatelessWidget {
  const WatchedBar({
    super.key,
    required this.duration,
    required this.position,
    required this.watched,
    this.offset = 0,
  });

  final double duration;
  final double position;
  final double offset;
  final List<TimeRange> watched;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Semantics(
      label:
          'Playback position ${playClock(position)} of ${playClock(duration)}',
      child: SizedBox(
        height: 10,
        child: ClipRRect(
          borderRadius: BorderRadius.circular(5),
          child: LayoutBuilder(
            builder: (_, box) {
              double x(double seconds) => duration <= 0
                  ? 0
                  : (seconds / duration).clamp(0.0, 1.0) * box.maxWidth;
              return Stack(
                children: [
                  Positioned.fill(
                    child: ColoredBox(color: colors.surfaceContainerHighest),
                  ),
                  for (final (from, to) in watched)
                    if (to > offset && from < offset + duration)
                      Positioned(
                        left: x(from - offset),
                        width: x(to - offset) - x(from - offset),
                        top: 0,
                        bottom: 0,
                        child: const ColoredBox(color: Color(0xFF16A34A)),
                      ),
                  Positioned(
                    left: (x(position) - 2).clamp(0.0, box.maxWidth),
                    width: 4,
                    top: 0,
                    bottom: 0,
                    child: ColoredBox(color: colors.primary),
                  ),
                ],
              );
            },
          ),
        ),
      ),
    );
  }
}

/// Speed choices up to the segment's limit; a locked segment shows 1×.
class SpeedMenu extends StatelessWidget {
  const SpeedMenu({
    super.key,
    required this.rate,
    required this.maxRate,
    required this.onChanged,
  });

  final double rate;
  final double maxRate;
  final ValueChanged<double> onChanged;

  @override
  Widget build(BuildContext context) {
    final speeds = [1.0, 1.25, 1.5].where((s) => s <= maxRate + 0.001).toList();
    String label(double s) => '${s == s.roundToDouble() ? s.round() : s}×';
    if (speeds.length < 2) {
      return Tooltip(
        message: 'Speed is locked for this segment',
        child: Text(label(1)),
      );
    }
    return PopupMenuButton<double>(
      tooltip: 'Playback speed',
      onSelected: onChanged,
      itemBuilder: (_) => [
        for (final s in speeds) PopupMenuItem(value: s, child: Text(label(s))),
      ],
      child: Padding(
        padding: const EdgeInsets.all(8),
        child: Text(label(rate)),
      ),
    );
  }
}
