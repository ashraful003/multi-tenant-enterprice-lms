import 'package:equatable/equatable.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../domain/entities/learning_summary.dart';
import '../../domain/entities/lesson.dart';
import 'learning_controller.dart';

class QuizState extends Equatable {
  const QuizState({
    required this.answers,
    required this.startedAt,
    required this.timeLimit,
    this.index = 0,
    this.submitting = false,
  });

  final List<int> answers;
  final int index;
  final bool submitting;
  final DateTime startedAt;

  final Duration timeLimit;

  int get selected => answers[index];
  bool get isLast => index == answers.length - 1;
  bool get isFirst => index == 0;
  int get answeredCount => answers.where((a) => a >= 0).length;
  int get unansweredCount => answers.length - answeredCount;

  Duration remaining(DateTime now) {
    final left = timeLimit - now.difference(startedAt);
    return left.isNegative ? Duration.zero : left;
  }

  QuizState copyWith({List<int>? answers, int? index, bool? submitting}) {
    return QuizState(
      answers: answers ?? this.answers,
      index: index ?? this.index,
      submitting: submitting ?? this.submitting,
      startedAt: startedAt,
      timeLimit: timeLimit,
    );
  }

  @override
  List<Object?> get props => [answers, index, submitting, startedAt, timeLimit];
}

class QuizController extends Notifier<QuizState> {
  QuizController(this.lesson);

  final Lesson lesson;

  static const perQuestion = Duration(seconds: 90);

  @override
  QuizState build() => QuizState(
    answers: List.filled(lesson.questions.length, -1),
    startedAt: DateTime.now(),
    timeLimit: perQuestion * lesson.questions.length,
  );

  void select(int option) {
    final answers = [...state.answers]..[state.index] = option;
    state = state.copyWith(answers: answers);
  }

  void next() {
    if (state.isLast) return;
    state = state.copyWith(index: state.index + 1);
  }

  void previous() {
    if (state.isFirst) return;
    state = state.copyWith(index: state.index - 1);
  }

  Future<QuizResult> submit() async {
    state = state.copyWith(submitting: true);
    try {
      final elapsed = DateTime.now().difference(state.startedAt);
      return await ref
          .read(learningControllerProvider.notifier)
          .submitQuiz(
            lesson: lesson,
            answers: state.answers,
            timeTaken: elapsed > state.timeLimit ? state.timeLimit : elapsed,
          );
    } finally {
      if (ref.mounted) state = state.copyWith(submitting: false);
    }
  }
}

final quizControllerProvider = NotifierProvider.autoDispose
    .family<QuizController, QuizState, Lesson>(QuizController.new);
