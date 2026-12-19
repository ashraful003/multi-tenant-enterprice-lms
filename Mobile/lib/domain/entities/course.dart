import 'package:equatable/equatable.dart';

enum Difficulty { beginner, intermediate, advanced }

extension DifficultyX on Difficulty {
  String get label => switch (this) {
    Difficulty.beginner => 'Beginner',
    Difficulty.intermediate => 'Intermediate',
    Difficulty.advanced => 'Advanced',
  };
}

class Course extends Equatable {
  const Course({
    required this.id,
    required this.title,
    required this.subtitle,
    required this.description,
    required this.instructor,
    required this.instructorTitle,
    required this.categoryId,
    required this.image,
    required this.durationMinutes,
    required this.difficulty,
    required this.rating,
    required this.ratingCount,
    required this.learnersCount,
    required this.lessonIds,
    required this.learningOutcomes,
    required this.targetAudience,
    required this.createdAt,
    this.tags = const [],
    this.isFeatured = false,
    this.isPopular = false,
    this.hasCertificate = true,
  });

  final String id;
  final String title;

  final String subtitle;
  final String description;
  final String instructor;
  final String instructorTitle;
  final String categoryId;

  final String image;
  final int durationMinutes;
  final Difficulty difficulty;
  final double rating;
  final int ratingCount;
  final int learnersCount;
  final List<String> lessonIds;
  final List<String> learningOutcomes;
  final List<String> targetAudience;
  final DateTime createdAt;
  final List<String> tags;
  final bool isFeatured;
  final bool isPopular;
  final bool hasCertificate;

  int get lessonCount => lessonIds.length;

  @override
  List<Object?> get props => [
    id,
    title,
    subtitle,
    description,
    instructor,
    instructorTitle,
    categoryId,
    image,
    durationMinutes,
    difficulty,
    rating,
    ratingCount,
    learnersCount,
    lessonIds,
    learningOutcomes,
    targetAudience,
    createdAt,
    tags,
    isFeatured,
    isPopular,
    hasCertificate,
  ];
}
