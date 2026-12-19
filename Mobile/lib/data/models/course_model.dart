import 'package:hive/hive.dart';

import '../../core/constants/app_constants.dart';
import '../../domain/entities/course.dart';
import 'hive_fields.dart';

class CourseModel extends Course {
  const CourseModel({
    required super.id,
    required super.title,
    required super.subtitle,
    required super.description,
    required super.instructor,
    required super.instructorTitle,
    required super.categoryId,
    required super.image,
    required super.durationMinutes,
    required super.difficulty,
    required super.rating,
    required super.ratingCount,
    required super.learnersCount,
    required super.lessonIds,
    required super.learningOutcomes,
    required super.targetAudience,
    required super.createdAt,
    super.tags,
    super.isFeatured,
    super.isPopular,
    super.hasCertificate,
  });

  factory CourseModel.fromEntity(Course c) => c is CourseModel
      ? c
      : CourseModel(
          id: c.id,
          title: c.title,
          subtitle: c.subtitle,
          description: c.description,
          instructor: c.instructor,
          instructorTitle: c.instructorTitle,
          categoryId: c.categoryId,
          image: c.image,
          durationMinutes: c.durationMinutes,
          difficulty: c.difficulty,
          rating: c.rating,
          ratingCount: c.ratingCount,
          learnersCount: c.learnersCount,
          lessonIds: c.lessonIds,
          learningOutcomes: c.learningOutcomes,
          targetAudience: c.targetAudience,
          createdAt: c.createdAt,
          tags: c.tags,
          isFeatured: c.isFeatured,
          isPopular: c.isPopular,
          hasCertificate: c.hasCertificate,
        );
}

class CourseModelAdapter extends TypeAdapter<CourseModel> {
  @override
  final int typeId = HiveTypeIds.course;

  @override
  CourseModel read(BinaryReader reader) {
    final f = reader.readFields();
    final diff = f.integer(9).clamp(0, Difficulty.values.length - 1);
    return CourseModel(
      id: f.str(0),
      title: f.str(1),
      subtitle: f.str(2),
      description: f.str(3),
      instructor: f.str(4),
      instructorTitle: f.str(5),
      categoryId: f.str(6),
      image: f.str(7),
      durationMinutes: f.integer(8),
      difficulty: Difficulty.values[diff],
      rating: f.dbl(10),
      ratingCount: f.integer(11),
      learnersCount: f.integer(12),
      lessonIds: f.strings(13),
      learningOutcomes: f.strings(14),
      targetAudience: f.strings(15),
      createdAt: f.date(16),
      tags: f.strings(17),
      isFeatured: f.boolean(18),
      isPopular: f.boolean(19),
      hasCertificate: f.boolean(20, true),
    );
  }

  @override
  void write(BinaryWriter writer, CourseModel c) {
    writer.writeFields({
      0: c.id,
      1: c.title,
      2: c.subtitle,
      3: c.description,
      4: c.instructor,
      5: c.instructorTitle,
      6: c.categoryId,
      7: c.image,
      8: c.durationMinutes,
      9: c.difficulty.index,
      10: c.rating,
      11: c.ratingCount,
      12: c.learnersCount,
      13: c.lessonIds,
      14: c.learningOutcomes,
      15: c.targetAudience,
      16: c.createdAt,
      17: c.tags,
      18: c.isFeatured,
      19: c.isPopular,
      20: c.hasCertificate,
    });
  }
}
