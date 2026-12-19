import 'package:hive/hive.dart';

import '../../core/constants/app_constants.dart';
import '../../domain/entities/lesson.dart';
import 'hive_fields.dart';

class QuizQuestionModel extends QuizQuestion {
  const QuizQuestionModel({
    required super.id,
    required super.question,
    required super.options,
    required super.correctIndex,
    required super.explanation,
  });

  factory QuizQuestionModel.fromEntity(QuizQuestion q) => q is QuizQuestionModel
      ? q
      : QuizQuestionModel(
          id: q.id,
          question: q.question,
          options: q.options,
          correctIndex: q.correctIndex,
          explanation: q.explanation,
        );
}

class QuizQuestionModelAdapter extends TypeAdapter<QuizQuestionModel> {
  @override
  final int typeId = HiveTypeIds.quizQuestion;

  @override
  QuizQuestionModel read(BinaryReader reader) {
    final f = reader.readFields();
    return QuizQuestionModel(
      id: f.str(0),
      question: f.str(1),
      options: f.strings(2),
      correctIndex: f.integer(3),
      explanation: f.str(4),
    );
  }

  @override
  void write(BinaryWriter writer, QuizQuestionModel q) {
    writer.writeFields({
      0: q.id,
      1: q.question,
      2: q.options,
      3: q.correctIndex,
      4: q.explanation,
    });
  }
}

class LessonModel extends Lesson {
  const LessonModel({
    required super.id,
    required super.courseId,
    required super.section,
    required super.order,
    required super.title,
    required super.description,
    required super.content,
    required super.type,
    required super.durationSeconds,
    super.keyPoints,
    super.questions,
  });

  factory LessonModel.fromEntity(Lesson l) => l is LessonModel
      ? l
      : LessonModel(
          id: l.id,
          courseId: l.courseId,
          section: l.section,
          order: l.order,
          title: l.title,
          description: l.description,
          content: l.content,
          type: l.type,
          durationSeconds: l.durationSeconds,
          keyPoints: l.keyPoints,
          questions: l.questions,
        );
}

class LessonModelAdapter extends TypeAdapter<LessonModel> {
  @override
  final int typeId = HiveTypeIds.lesson;

  @override
  LessonModel read(BinaryReader reader) {
    final f = reader.readFields();
    final type = f.integer(7).clamp(0, LessonType.values.length - 1);
    return LessonModel(
      id: f.str(0),
      courseId: f.str(1),
      section: f.str(2),
      order: f.integer(3),
      title: f.str(4),
      description: f.str(5),
      content: f.str(6),
      type: LessonType.values[type],
      durationSeconds: f.integer(8),
      keyPoints: f.strings(9),
      questions: f.list<QuizQuestionModel>(10),
    );
  }

  @override
  void write(BinaryWriter writer, LessonModel l) {
    writer.writeFields({
      0: l.id,
      1: l.courseId,
      2: l.section,
      3: l.order,
      4: l.title,
      5: l.description,
      6: l.content,
      7: l.type.index,
      8: l.durationSeconds,
      9: l.keyPoints,
      10: l.questions.map(QuizQuestionModel.fromEntity).toList(),
    });
  }
}
