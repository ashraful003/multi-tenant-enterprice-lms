import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';

import '../../../core/theme/app_dimensions.dart';
import '../../../data/datasources/remote/quiz_models.dart';
import '../../../data/datasources/remote/training_api.dart';
import '../../../data/datasources/remote/training_models.dart';
import '../../providers/training_providers.dart';
import 'widgets/quiz_question.dart';

const _autosaveEvery = Duration(seconds: 15);

/// A server-timed quiz: answers are saved as they are written and handed in when time runs out.
class TrainingQuizScreen extends ConsumerStatefulWidget {
  const TrainingQuizScreen({super.key, required this.quizId});

  final String quizId;

  @override
  ConsumerState<TrainingQuizScreen> createState() => _TrainingQuizScreenState();
}

class _TrainingQuizScreenState extends ConsumerState<TrainingQuizScreen> {
  QuizOverview? _overview;
  QuizPaper? _paper;
  QuizResult? _handedIn;
  final Map<String, Json> _answers = {};
  final Map<String, QuizAttachment> _files = {};
  String? _error;
  bool _busy = false;
  bool _dirty = false;
  DateTime? _deadline;
  Duration? _left;
  Timer? _autosave;
  Timer? _clock;
  late final AppLifecycleListener _lifecycle;

  TrainingApi get _api => ref.read(trainingApiProvider);

  @override
  void initState() {
    super.initState();
    _lifecycle = AppLifecycleListener(onInactive: _save);
    _load();
  }

  @override
  void dispose() {
    _lifecycle.dispose();
    _stopTimers();
    _save();
    super.dispose();
  }

  void _stopTimers() {
    _autosave?.cancel();
    _clock?.cancel();
  }

  Future<void> _load() async {
    try {
      final overview = await _api.quiz(widget.quizId);
      if (mounted) setState(() => _overview = overview);
    } on TrainingException catch (e) {
      if (mounted) setState(() => _error = e.message);
    }
  }

  /// Runs one server call, showing what went wrong if it did.
  Future<void> _call(Future<void> Function() work) async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await work();
    } on TrainingException catch (e) {
      if (mounted) setState(() => _error = e.message);
    }
    if (mounted) setState(() => _busy = false);
  }

  Future<void> _start() => _call(() async {
    final paper = await _api.startQuiz(widget.quizId);
    if (!mounted) return;
    _answers
      ..clear()
      // an ordering question left untouched means "the order shown is my answer"
      ..addAll({
        for (final q in paper.questions)
          if (q.items.isNotEmpty)
            q.id: {
              'orderedIds': [for (final i in q.items) i.id],
            },
      })
      ..addAll(paper.drafts);
    _files
      ..clear()
      ..addAll(paper.attachments);
    _handedIn = null;
    final left = paper.timeLeft;
    _deadline = left == null ? null : DateTime.now().add(left);
    _left = left;
    _autosave = Timer.periodic(_autosaveEvery, (_) => _save());
    if (_deadline != null) {
      _clock = Timer.periodic(const Duration(seconds: 1), (_) => _tick());
    }
    setState(() => _paper = paper);
  });

  void _tick() {
    final left = _deadline!.difference(DateTime.now());
    setState(() => _left = left.isNegative ? Duration.zero : left);
    if (left.inSeconds <= 0) {
      _clock?.cancel();
      _submit();
    }
  }

  Future<void> _save() async {
    final paper = _paper;
    if (!_dirty || paper == null) return;
    _dirty = false;
    try {
      await ref.read(trainingApiProvider).saveQuizDraft(
        widget.quizId,
        paper.attemptId,
        {..._answers},
      );
    } on TrainingException {
      _dirty = true; // tried again at the next tick
    }
  }

  Future<void> _submit() => _call(() async {
    final paper = _paper;
    if (paper == null) return;
    final result = await _api.submitQuiz(widget.quizId, paper.attemptId, {
      ..._answers,
    });
    _stopTimers();
    _dirty = false;
    await _load();
    if (mounted) {
      setState(() {
        _paper = null;
        _handedIn = result;
      });
    }
  });

  Future<void> _attach(String attemptId, String questionId) => _call(() async {
    final photo = await ImagePicker().pickImage(
      source: ImageSource.gallery,
      maxWidth: 2000,
      imageQuality: 85,
    );
    if (photo == null) return;
    await _save();
    final added = await _api.attachToAnswer(
      widget.quizId,
      attemptId,
      questionId,
      photo.name,
      await photo.readAsBytes(),
    );
    if (mounted) setState(() => _files[questionId] = added);
  });

  String _clockText(Duration d) =>
      '${d.inMinutes}:${(d.inSeconds % 60).toString().padLeft(2, '0')}';

  List<Widget> _attempt(QuizPaper paper) => [
    for (final (i, q) in paper.questions.indexed)
      QuizQuestionField(
        key: ValueKey('${paper.attemptId}-${q.id}'),
        question: q,
        number: i + 1,
        answer: _answers[q.id] ?? const {},
        attachment: _files[q.id],
        onChanged: (value) => setState(() {
          _dirty = true;
          _answers[q.id] = value;
        }),
        onAttach: () => _attach(paper.attemptId, q.id),
      ),
    const SizedBox(height: AppSpacing.md),
    FilledButton(
      onPressed: _busy ? null : _submit,
      child: Text(_busy ? 'Working…' : 'Hand in answers'),
    ),
  ];

  List<Widget> _summary(QuizOverview overview) {
    final theme = Theme.of(context);
    final result = overview.lastResult;
    final sentBack = [
      ...?result?.items.where((i) => i.sentBack).map((i) => i.question.id),
    ];
    final handedIn = _handedIn;
    return [
      Text(overview.subtitle, style: theme.textTheme.bodySmall),
      const SizedBox(height: AppSpacing.sm),
      Text(
        [
          '${overview.questionCount} question(s)',
          'pass mark ${overview.passThresholdPct}%',
          '${overview.attemptsUsed} of ${overview.maxAttempts} attempts used',
          if (overview.timeLimitSec != null)
            '${(overview.timeLimitSec! / 60).ceil()} min limit',
          if (overview.hasWritten) 'written answers are marked by your trainer',
        ].join(' · '),
      ),
      if (overview.canStart || overview.running) ...[
        const SizedBox(height: AppSpacing.md),
        FilledButton(
          onPressed: _busy ? null : _start,
          child: Text(
            overview.running
                ? 'Resume attempt'
                : overview.attemptsUsed > 0
                ? 'Try again'
                : 'Start quiz',
          ),
        ),
      ],
      if (overview.blockedBecause != null)
        Padding(
          padding: const EdgeInsets.only(top: AppSpacing.md),
          child: Text(overview.blockedBecause!),
        ),
      if (result != null) ...[
        const SizedBox(height: AppSpacing.lg),
        Text(
          [
            sentBack.isNotEmpty
                ? 'Your trainer asked for changes'
                : result.waiting
                ? 'Handed in: waiting for your trainer'
                : result.isPassed == true
                ? 'Passed'
                : 'Not passed',
            if (result.percentageScore != null)
              '${result.percentageScore!.round()}%',
          ].join(' · '),
          style: theme.textTheme.titleMedium,
        ),
        if (handedIn?.attemptId == result.attemptId) ...[
          if (handedIn!.late)
            const Text(
              'The time ran out, so only answers saved before then counted.',
            ),
          if (handedIn.segmentStatus == 'completed_pending_final_review')
            const Text(
              'You can carry on. The certificate waits for your written answers.',
            ),
          if (handedIn.rewatchRequired)
            const Text('Watch the segment again before your next try.'),
        ],
        const SizedBox(height: AppSpacing.sm),
        for (final (i, item) in result.items.indexed) ...[
          QuizQuestionField(
            key: ValueKey('${result.attemptId}-${item.question.id}'),
            question: item.question,
            number: i + 1,
            answer: item.sentBack
                ? _answers[item.question.id] ?? item.response
                : item.response,
            attachment: _files[item.question.id] ?? item.attachment,
            onChanged: item.sentBack
                ? (v) => setState(() => _answers[item.question.id] = v)
                : null,
            onAttach: item.sentBack
                ? () => _attach(result.attemptId, item.question.id)
                : null,
          ),
          if (item.pointsAwarded != null)
            Text('${item.pointsAwarded} of ${item.question.points} points'),
          if (item.feedback != null) Text('Trainer: ${item.feedback}'),
          if (item.explanation != null) Text(item.explanation!),
          const SizedBox(height: AppSpacing.sm),
        ],
        if (sentBack.isNotEmpty)
          FilledButton(
            onPressed: _busy
                ? null
                : () => _call(() async {
                    await _api.reviseQuiz(widget.quizId, result.attemptId, {
                      for (final item in result.items)
                        if (item.sentBack)
                          item.question.id:
                              _answers[item.question.id] ?? item.response,
                    });
                    await _load();
                  }),
            child: const Text('Send the changes back'),
          ),
      ],
    ];
  }

  @override
  Widget build(BuildContext context) {
    final overview = _overview;
    final paper = _paper;
    return Scaffold(
      appBar: AppBar(
        title: Text(overview?.title ?? 'Quiz'),
        actions: [
          if (paper != null && _left != null)
            Padding(
              padding: const EdgeInsets.only(right: AppSpacing.md),
              child: Center(
                child: Text(
                  '${_clockText(_left!)} left',
                  semanticsLabel: 'Time left ${_clockText(_left!)}',
                ),
              ),
            ),
        ],
      ),
      body: SafeArea(
        child: overview == null
            ? Center(
                child: _error == null
                    ? const CircularProgressIndicator()
                    : Text(_error!, textAlign: TextAlign.center),
              )
            : SingleChildScrollView(
                padding: const EdgeInsets.all(AppSpacing.md),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    if (_error != null)
                      Padding(
                        padding: const EdgeInsets.only(bottom: AppSpacing.sm),
                        child: Text(
                          _error!,
                          style: TextStyle(
                            color: Theme.of(context).colorScheme.error,
                          ),
                        ),
                      ),
                    ...paper == null ? _summary(overview) : _attempt(paper),
                  ],
                ),
              ),
      ),
    );
  }
}
