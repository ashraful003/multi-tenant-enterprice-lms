import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/routes/app_routes.dart';
import '../../../core/theme/app_dimensions.dart';
import '../../../data/datasources/remote/training_api.dart';
import '../../../data/datasources/remote/training_models.dart';
import '../../providers/training_providers.dart';
import '../../services/playback_reporter.dart';
import 'widgets/slide_segment.dart';
import 'widgets/video_segment.dart';

/// Opens a play session for one segment and shows the matching player.
class SegmentPlayerScreen extends ConsumerStatefulWidget {
  const SegmentPlayerScreen({super.key, required this.segmentId});

  final String segmentId;

  @override
  ConsumerState<SegmentPlayerScreen> createState() =>
      _SegmentPlayerScreenState();
}

class _SegmentPlayerScreenState extends ConsumerState<SegmentPlayerScreen> {
  PlaySession? _session;
  String? _error;
  String _status = '';
  bool _elsewhere = false;

  @override
  void initState() {
    super.initState();
    _open();
  }

  Future<void> _open() async {
    setState(() {
      _session = null;
      _error = null;
      _elsewhere = false;
    });
    final api = ref.read(trainingApiProvider);
    try {
      await PlaybackReporter.sendKept(
        widget.segmentId,
        api.heartbeat,
        ref.read(beatStoreProvider),
      );
      final session = await api.openSession(widget.segmentId);
      if (mounted) {
        setState(() {
          _session = session;
          _status = session.status;
        });
      }
    } on TrainingException catch (e) {
      if (mounted) setState(() => _error = e.message);
    }
  }

  /// The player is reopened on the way back: the quiz may have completed or reset the segment.
  Future<void> _openQuiz(PlaySession session) async {
    await context.push(
      AppRoutes.trainingQuiz(session.courseId, session.quizId!),
    );
    if (mounted) await _open();
  }

  Widget _message(String text, {String? action, VoidCallback? onAction}) =>
      Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(text, textAlign: TextAlign.center),
            if (action != null) ...[
              const SizedBox(height: AppSpacing.md),
              FilledButton(onPressed: onAction, child: Text(action)),
            ],
          ],
        ),
      );

  Widget _body() {
    final session = _session;
    if (_error != null) {
      return _message(_error!, action: 'Try again', onAction: _open);
    }
    if (_elsewhere) {
      return _message(
        'Your training is playing somewhere else.\nOnly one player counts at a time.',
        action: 'Play here',
        onAction: _open,
      );
    }
    if (session == null) {
      return const Center(child: CircularProgressIndicator());
    }

    void answered(PlayAnswer answer) {
      if (mounted) setState(() => _status = answer.status);
    }

    void elsewhere() {
      if (mounted) setState(() => _elsewhere = true);
    }

    final api = ref.read(trainingApiProvider);
    final store = ref.read(beatStoreProvider);
    final done = doneStatuses.contains(_status);
    final quizWaiting =
        !done &&
        session.hasQuiz &&
        !const {'available', 'in_progress', ''}.contains(_status);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Expanded(
          child: session.isVideo
              ? VideoSegment(
                  key: ValueKey(session.playSessionId),
                  session: session,
                  api: api,
                  store: store,
                  onAnswer: answered,
                  onElsewhere: elsewhere,
                )
              : SlideSegment(
                  key: ValueKey(session.playSessionId),
                  session: session,
                  api: api,
                  store: store,
                  onAnswer: answered,
                  onElsewhere: elsewhere,
                ),
        ),
        if (done)
          Padding(
            padding: const EdgeInsets.only(top: AppSpacing.sm),
            child: FilledButton.icon(
              onPressed: () => Navigator.of(context).maybePop(),
              icon: const Icon(Icons.check_circle_rounded),
              label: const Text('Segment complete. Back to the course'),
            ),
          ),
        if (quizWaiting)
          Padding(
            padding: const EdgeInsets.only(top: AppSpacing.sm),
            child: FilledButton.icon(
              onPressed: () => _openQuiz(session),
              icon: const Icon(Icons.quiz_outlined),
              label: const Text('Open the checkpoint quiz'),
            ),
          ),
        if (done && session.hasQuiz)
          TextButton(
            onPressed: () => _openQuiz(session),
            child: const Text('Quiz result'),
          ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(_session?.title ?? 'Lesson')),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.md),
          child: _body(),
        ),
      ),
    );
  }
}
