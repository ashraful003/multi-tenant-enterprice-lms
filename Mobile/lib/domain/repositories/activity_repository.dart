import '../entities/learning_activity.dart';

abstract class ActivityRepository {
  Future<LearningActivity> getActivity(String userId);

  Future<void> addSeconds(String userId, DateTime day, int seconds);
}
