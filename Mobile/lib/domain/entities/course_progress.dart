import 'package:equatable/equatable.dart';

enum ProgressStatus { notStarted, inProgress, completed }

extension ProgressStatusX on ProgressStatus {
  String get label => switch (this) {
    ProgressStatus.notStarted => 'Not Started',
    ProgressStatus.inProgress => 'In Progress',
    ProgressStatus.completed => 'Completed',
  };
}

class CourseProgress extends Equatable {
  const CourseProgress({
    required this.id,
    required this.userId,
    required this.courseId,
    required this.totalLessons,
    required this.enrolledAt,
    required this.lastAccessedAt,
    this.completedLessonIds = const [],
    this.lastLessonId,
    this.completedAt,
    this.quizScores = const {},
    this.learningSeconds = 0,
  });

  final String id;
  final String userId;
  final String courseId;
  final int totalLessons;
  final List<String> completedLessonIds;
  final String? lastLessonId;
  final DateTime enrolledAt;
  final DateTime lastAccessedAt;
  final DateTime? completedAt;

  final Map<String, int> quizScores;
  final int learningSeconds;

  int get completedCount => completedLessonIds.length;

  double get fraction =>
      totalLessons == 0 ? 0 : (completedCount / totalLessons).clamp(0, 1);

  int get percent => (fraction * 100).round();

  bool get isCompleted => completedAt != null || fraction >= 1;

  ProgressStatus get status {
    if (isCompleted) return ProgressStatus.completed;
    if (completedCount > 0) return ProgressStatus.inProgress;
    return ProgressStatus.notStarted;
  }

  bool isLessonCompleted(String lessonId) =>
      completedLessonIds.contains(lessonId);

  double? get averageQuizScore {
    if (quizScores.isEmpty) return null;
    final total = quizScores.values.fold<int>(0, (a, b) => a + b);
    return total / quizScores.length;
  }

  CourseProgress copyWith({
    int? totalLessons,
    List<String>? completedLessonIds,
    String? lastLessonId,
    DateTime? lastAccessedAt,
    DateTime? completedAt,
    Map<String, int>? quizScores,
    int? learningSeconds,
  }) {
    return CourseProgress(
      id: id,
      userId: userId,
      courseId: courseId,
      enrolledAt: enrolledAt,
      totalLessons: totalLessons ?? this.totalLessons,
      completedLessonIds: completedLessonIds ?? this.completedLessonIds,
      lastLessonId: lastLessonId ?? this.lastLessonId,
      lastAccessedAt: lastAccessedAt ?? this.lastAccessedAt,
      completedAt: completedAt ?? this.completedAt,
      quizScores: quizScores ?? this.quizScores,
      learningSeconds: learningSeconds ?? this.learningSeconds,
    );
  }

  @override
  List<Object?> get props => [
    id,
    userId,
    courseId,
    totalLessons,
    completedLessonIds,
    lastLessonId,
    enrolledAt,
    lastAccessedAt,
    completedAt,
    quizScores,
    learningSeconds,
  ];
}
