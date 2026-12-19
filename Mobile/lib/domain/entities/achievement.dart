import 'package:equatable/equatable.dart';

import 'learning_summary.dart';

class Achievement extends Equatable {
  const Achievement({
    required this.id,
    required this.title,
    required this.description,
    required this.earnedText,
    required this.unlocked,
    required this.progress,
  });

  final String id;
  final String title;

  final String description;

  final String earnedText;
  final bool unlocked;

  final double progress;

  static const safetyCourseId = 'fire-safety-training';

  static const streakGoal = 7;

  static List<Achievement> evaluate(LearningSummary s, {int streak = 0}) {
    double ratio(num value, num goal) => (value / goal).clamp(0, 1).toDouble();
    final safety = s.enrolled
        .where((e) => e.course.id == safetyCourseId)
        .firstOrNull;
    return [
      Achievement(
        id: 'first_course',
        title: 'First Course',
        description: 'Complete your first course',
        earnedText: 'Completed your first course',
        unlocked: s.completed.isNotEmpty,
        progress: ratio(s.completed.length, 1),
      ),
      Achievement(
        id: 'safety_champion',
        title: 'Safety Champion',
        description: 'Complete Fire Safety Training',
        earnedText: 'Completed Fire Safety Training',
        unlocked: safety?.progress.isCompleted ?? false,
        progress: safety?.progress.fraction ?? 0,
      ),
      Achievement(
        id: 'consistent_learner',
        title: 'Consistent Learner',
        description: 'Learn $streakGoal days in a row',
        earnedText: '$streakGoal day learning streak',
        unlocked: streak >= streakGoal,
        progress: ratio(streak, streakGoal),
      ),
      Achievement(
        id: 'knowledge_builder',
        title: 'Knowledge Builder',
        description: 'Earn 3 certificates',
        earnedText: 'Earned 3 certificates',
        unlocked: s.certificatesCount >= 3,
        progress: ratio(s.certificatesCount, 3),
      ),
    ];
  }

  @override
  List<Object?> get props => [
    id,
    title,
    description,
    earnedText,
    unlocked,
    progress,
  ];
}
