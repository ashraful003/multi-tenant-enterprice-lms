import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../domain/entities/lesson.dart';
import '../../../widgets/course_visuals.dart';

class VideoPlaceholder extends StatefulWidget {
  const VideoPlaceholder({
    super.key,
    required this.lesson,
    this.image,
    this.poster,
    this.badge,
    this.initialValue = 0,
    this.initialSpeed = 1,
    this.autoPlay = false,
    this.fullscreen = false,
  });

  final Lesson lesson;
  final String? image;

  final String? poster;

  static double aspectFor(String? poster) =>
      poster == null ? 16 / 9 : 393 / 203;

  final String? badge;

  final double initialValue;
  final double initialSpeed;
  final bool autoPlay;

  final bool fullscreen;

  @override
  State<VideoPlaceholder> createState() => _VideoPlaceholderState();
}

typedef _PlayerState = ({double value, double speed, bool playing});

class _VideoPlaceholderState extends State<VideoPlaceholder>
    with SingleTickerProviderStateMixin {
  static const _speeds = [1.0, 1.25, 1.5, 2.0];

  late double _speed = widget.initialSpeed;
  late final AnimationController _timeline = AnimationController(
    vsync: this,
    value: widget.initialValue,
    duration: _durationFor(_speed),
  );
  bool _captions = false;

  Duration _durationFor(double speed) => Duration(
    milliseconds: (widget.lesson.durationSeconds * 1000 / 20 / speed).round(),
  );

  @override
  void initState() {
    super.initState();
    if (widget.autoPlay) _timeline.forward();
  }

  @override
  void dispose() {
    _timeline.dispose();
    super.dispose();
  }

  void _toggle() {
    if (_timeline.isAnimating) {
      _timeline.stop();
    } else {
      if (_timeline.isCompleted) _timeline.reset();
      _timeline.forward();
    }
    setState(() {});
  }

  void _cycleSpeed() {
    final i = _speeds.indexOf(_speed);
    setState(() => _speed = _speeds[(i + 1) % _speeds.length]);
    _timeline.duration = _durationFor(_speed);
    if (_timeline.isAnimating) _timeline.forward();
  }

  Future<void> _toggleFullscreen() async {
    final state = (
      value: _timeline.value,
      speed: _speed,
      playing: _timeline.isAnimating,
    );
    if (widget.fullscreen) {
      Navigator.of(context).pop<_PlayerState>(state);
      return;
    }
    _timeline.stop();
    final result = await Navigator.of(context, rootNavigator: true)
        .push<_PlayerState>(
          PageRouteBuilder(
            opaque: true,
            pageBuilder: (_, _, _) => _FullscreenPlayer(
              lesson: widget.lesson,
              image: widget.image,
              poster: widget.poster,
              badge: widget.badge,
              state: state,
            ),
          ),
        );
    if (!mounted || result == null) return;
    setState(() {
      _speed = result.speed;
      _timeline
        ..duration = _durationFor(_speed)
        ..value = result.value;
    });
    if (result.playing) _timeline.forward();
  }

  @override
  Widget build(BuildContext context) {
    final art = CourseVisuals.artFor(widget.image ?? '');
    final isReading = widget.lesson.type == LessonType.reading;
    final total = widget.lesson.durationSeconds;
    final keyPoints = widget.lesson.keyPoints;

    final player = Stack(
      fit: StackFit.expand,
      children: [
        if (widget.poster != null) ...[
          const ColoredBox(color: Color(0xFF16181B)),
          Align(
            alignment: Alignment.topCenter,
            child: Image.asset(
              widget.poster!,
              width: double.infinity,
              fit: BoxFit.fitWidth,
              alignment: Alignment.topCenter,
              filterQuality: FilterQuality.high,
            ),
          ),
        ] else ...[
          DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: [
                  const Color(0xFF0B1220),
                  art.colors.last.withValues(alpha: 0.9),
                ],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
            ),
          ),
          Center(
            child: Icon(
              art.icon,
              size: 120,
              color: Colors.white.withValues(alpha: 0.12),
            ),
          ),
        ],
        const Positioned(
          left: 0,
          right: 0,
          bottom: 0,
          height: 70,
          child: DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [Colors.transparent, Color(0xAA000000)],
              ),
            ),
          ),
        ),
        if (widget.badge != null)
          Positioned(
            left: AppSpacing.sm,
            top: AppSpacing.sm,
            child: _Badge(
              icon: isReading
                  ? Icons.article_rounded
                  : Icons.smart_display_rounded,
              text: widget.badge!,
            ),
          ),
        if (isReading)
          Positioned(
            left: AppSpacing.md,
            right: AppSpacing.md,
            bottom: AppSpacing.md,
            child: Text(
              '${(total / 60).ceil()} min read · open Notes below',
              style: TextStyle(
                color: Colors.white.withValues(alpha: 0.85),
                fontSize: 12,
              ),
            ),
          )
        else ...[
          if (_captions && keyPoints.isNotEmpty)
            Positioned(
              left: AppSpacing.lg,
              right: AppSpacing.lg,
              bottom: 52,
              child: AnimatedBuilder(
                animation: _timeline,
                builder: (_, _) {
                  final i = (_timeline.value * keyPoints.length).floor().clamp(
                    0,
                    keyPoints.length - 1,
                  );
                  return Center(
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 3,
                      ),
                      color: Colors.black.withValues(alpha: 0.65),
                      child: Text(
                        keyPoints[i],
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 12,
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
          Positioned(
            left: 0,
            right: 0,
            bottom: 0,
            child: AnimatedBuilder(
              animation: _timeline,
              builder: (_, _) => _Controls(
                playing: _timeline.isAnimating,
                position: (_timeline.value * total).round(),
                total: total,
                value: _timeline.value,
                speed: _speed,
                captions: _captions,
                fullscreen: widget.fullscreen,
                onToggle: _toggle,
                onSpeed: _cycleSpeed,
                onCaptions: () => setState(() => _captions = !_captions),
                onFullscreen: _toggleFullscreen,
                onSeek: (v) => _timeline.value = v,
              ),
            ),
          ),
          Center(
            child: AnimatedBuilder(
              animation: _timeline,
              builder: (_, _) => IgnorePointer(
                ignoring: _timeline.isAnimating,
                child: AnimatedOpacity(
                  duration: AppDurations.fast,
                  opacity: _timeline.isAnimating ? 0 : 1,
                  child: IconButton(
                    tooltip: 'Play',
                    iconSize: 56,
                    onPressed: _toggle,
                    icon: Container(
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        border: Border.all(color: Colors.white, width: 2.5),
                        color: Colors.black.withValues(alpha: 0.25),
                      ),
                      padding: const EdgeInsets.all(6),
                      child: const Icon(
                        Icons.play_arrow_rounded,
                        color: Colors.white,
                        size: 38,
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ],
    );

    if (widget.fullscreen) return player;
    return AspectRatio(
      aspectRatio: VideoPlaceholder.aspectFor(widget.poster),
      child: player,
    );
  }
}

class _FullscreenPlayer extends StatefulWidget {
  const _FullscreenPlayer({
    required this.lesson,
    required this.state,
    this.image,
    this.poster,
    this.badge,
  });

  final Lesson lesson;
  final _PlayerState state;
  final String? image;
  final String? poster;
  final String? badge;

  @override
  State<_FullscreenPlayer> createState() => _FullscreenPlayerState();
}

class _FullscreenPlayerState extends State<_FullscreenPlayer> {
  @override
  void initState() {
    super.initState();
    SystemChrome.setPreferredOrientations([
      DeviceOrientation.landscapeLeft,
      DeviceOrientation.landscapeRight,
    ]);
    SystemChrome.setEnabledSystemUIMode(SystemUiMode.immersiveSticky);
  }

  @override
  void dispose() {
    SystemChrome.setPreferredOrientations(const []);
    SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.black,
      body: Center(
        child: AspectRatio(
          aspectRatio: VideoPlaceholder.aspectFor(widget.poster),
          child: VideoPlaceholder(
            lesson: widget.lesson,
            image: widget.image,
            poster: widget.poster,
            badge: widget.badge,
            initialValue: widget.state.value,
            initialSpeed: widget.state.speed,
            autoPlay: widget.state.playing,
            fullscreen: true,
          ),
        ),
      ),
    );
  }
}

class _Badge extends StatelessWidget {
  const _Badge({required this.icon, required this.text});
  final IconData icon;
  final String text;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
      decoration: BoxDecoration(
        color: Colors.black.withValues(alpha: 0.55),
        borderRadius: BorderRadius.circular(AppRadius.xs),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: Colors.white, size: 16),
          const SizedBox(width: 6),
          Text(
            text,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 12,
              fontWeight: FontWeight.w500,
            ),
          ),
        ],
      ),
    );
  }
}

class _Controls extends StatelessWidget {
  const _Controls({
    required this.playing,
    required this.position,
    required this.total,
    required this.value,
    required this.speed,
    required this.captions,
    required this.fullscreen,
    required this.onToggle,
    required this.onSpeed,
    required this.onCaptions,
    required this.onFullscreen,
    required this.onSeek,
  });

  final bool playing;
  final int position;
  final int total;
  final double value;
  final double speed;
  final bool captions;
  final bool fullscreen;
  final VoidCallback onToggle;
  final VoidCallback onSpeed;
  final VoidCallback onCaptions;
  final VoidCallback onFullscreen;
  final ValueChanged<double> onSeek;

  @override
  Widget build(BuildContext context) {
    const white = Colors.white;
    const label = TextStyle(color: white, fontSize: 11.5);
    final primary = Theme.of(context).colorScheme.primary;

    Widget boxed(String text, {required bool active, VoidCallback? onTap}) {
      return InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(4),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 2),
          decoration: BoxDecoration(
            color: active ? white : Colors.transparent,
            border: Border.all(color: white, width: 1.4),
            borderRadius: BorderRadius.circular(4),
          ),
          child: Text(
            text,
            style: label.copyWith(
              fontSize: 10.5,
              fontWeight: FontWeight.w700,
              color: active ? Colors.black : white,
            ),
          ),
        ),
      );
    }

    return Padding(
      padding: const EdgeInsets.fromLTRB(4, 0, 8, 4),
      child: Row(
        children: [
          IconButton(
            tooltip: playing ? 'Pause' : 'Play',
            visualDensity: VisualDensity.compact,
            onPressed: onToggle,
            icon: Icon(
              playing ? Icons.pause_rounded : Icons.play_arrow_rounded,
              color: white,
              size: 28,
            ),
          ),
          Text(
            '${Formatters.clock(position)} / ${Formatters.clock(total)}',
            style: label,
          ),
          Expanded(
            child: SliderTheme(
              data: SliderTheme.of(context).copyWith(
                trackHeight: 3,
                activeTrackColor: primary,
                inactiveTrackColor: white.withValues(alpha: 0.35),
                thumbColor: white,
                overlayShape: SliderComponentShape.noOverlay,
                thumbShape: const RoundSliderThumbShape(enabledThumbRadius: 6),
              ),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 10),
                child: Slider(value: value, onChanged: onSeek),
              ),
            ),
          ),
          boxed('CC', active: captions, onTap: onCaptions),
          const SizedBox(width: 8),
          boxed(
            '${speed.toStringAsFixed(speed * 10 % 1 == 0 ? 1 : 2)}x',
            active: false,
            onTap: onSpeed,
          ),
          const SizedBox(width: 4),
          IconButton(
            tooltip: fullscreen ? 'Exit fullscreen' : 'Fullscreen',
            visualDensity: VisualDensity.compact,
            onPressed: onFullscreen,
            icon: Icon(
              fullscreen
                  ? Icons.fullscreen_exit_rounded
                  : Icons.fullscreen_rounded,
              color: white,
              size: 26,
            ),
          ),
        ],
      ),
    );
  }
}
