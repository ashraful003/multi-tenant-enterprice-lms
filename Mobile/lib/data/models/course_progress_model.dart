import 'package:hive/hive.dart';

import '../../core/constants/app_constants.dart';
import '../../domain/entities/course_progress.dart';
import 'hive_fields.dart';

class CourseProgressModel extends CourseProgress {
  const CourseProgressModel({
    required super.id,
    required super.userId,
    required super.courseId,
    required super.totalLessons,
    required super.enrolledAt,
    required super.lastAccessedAt,
    super.completedLessonIds,
    super.lastLessonId,
    super.completedAt,
    super.quizScores,
    super.learningSeconds,
  });

  factory CourseProgressModel.fromEntity(CourseProgress p) =>
      p is CourseProgressModel
      ? p
      : CourseProgressModel(
          id: p.id,
          userId: p.userId,
          courseId: p.courseId,
          totalLessons: p.totalLessons,
          enrolledAt: p.enrolledAt,
          lastAccessedAt: p.lastAccessedAt,
          completedLessonIds: p.completedLessonIds,
          lastLessonId: p.lastLessonId,
          completedAt: p.completedAt,
          quizScores: p.quizScores,
          learningSeconds: p.learningSeconds,
        );
}

class CourseProgressModelAdapter extends TypeAdapter<CourseProgressModel> {
  @override
  final int typeId = HiveTypeIds.progress;

  @override
  CourseProgressModel read(BinaryReader reader) {
    final f = reader.readFields();
    return CourseProgressModel(
      id: f.str(0),
      userId: f.str(1),
      courseId: f.str(2),
      totalLessons: f.integer(3),
      completedLessonIds: f.strings(4),
      lastLessonId: f.strOrNull(5),
      enrolledAt: f.date(6),
      lastAccessedAt: f.date(7),
      completedAt: f.dateOrNull(8),
      quizScores: f.intMap(9),
      learningSeconds: f.integer(10),
    );
  }

  @override
  void write(BinaryWriter writer, CourseProgressModel p) {
    writer.writeFields({
      0: p.id,
      1: p.userId,
      2: p.courseId,
      3: p.totalLessons,
      4: p.completedLessonIds,
      5: p.lastLessonId,
      6: p.enrolledAt,
      7: p.lastAccessedAt,
      8: p.completedAt,
      9: p.quizScores,
      10: p.learningSeconds,
    });
  }
}
