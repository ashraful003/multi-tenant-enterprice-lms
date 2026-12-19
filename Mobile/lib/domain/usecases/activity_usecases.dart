import '../entities/learning_activity.dart';
import '../repositories/activity_repository.dart';

class GetLearningActivity {
  const GetLearningActivity(this._repo);
  final ActivityRepository _repo;

  Future<LearningActivity> call(String userId) => _repo.getActivity(userId);
}

class RecordLearningTime {
  const RecordLearningTime(this._repo);
  final ActivityRepository _repo;

  Future<void> call(String userId, int seconds, {DateTime? now}) async {
    if (seconds <= 0) return;
    await _repo.addSeconds(
      userId,
      LearningActivity.dayOf(now ?? DateTime.now()),
      seconds,
    );
  }
}
