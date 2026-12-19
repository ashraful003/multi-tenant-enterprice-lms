import 'package:equatable/equatable.dart';

enum LessonType { video, reading, quiz }

extension LessonTypeX on LessonType {
  String get label => switch (this) {
    LessonType.video => 'Video Lesson',
    LessonType.reading => 'Reading Material',
    LessonType.quiz => 'Knowledge Check',
  };
}

class QuizQuestion extends Equatable {
  const QuizQuestion({
    required this.id,
    required this.question,
    required this.options,
    required this.correctIndex,
    required this.explanation,
  });

  final String id;
  final String question;
  final List<String> options;
  final int correctIndex;
  final String explanation;

  @override
  List<Object?> get props => [id, question, options, correctIndex, explanation];
}

class Lesson extends Equatable {
  const Lesson({
    required this.id,
    required this.courseId,
    required this.section,
    required this.order,
    required this.title,
    required this.description,
    required this.content,
    required this.type,
    required this.durationSeconds,
    this.keyPoints = const [],
    this.questions = const [],
  });

  final String id;
  final String courseId;
  final String section;
  final int order;
  final String title;
  final String description;
  final String content;
  final LessonType type;
  final int durationSeconds;
  final List<String> keyPoints;
  final List<QuizQuestion> questions;

  bool get isQuiz => type == LessonType.quiz;

  @override
  List<Object?> get props => [
    id,
    courseId,
    section,
    order,
    title,
    description,
    content,
    type,
    durationSeconds,
    keyPoints,
    questions,
  ];
}
