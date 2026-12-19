import '../../core/errors/error_handler.dart';
import '../../domain/entities/learning_activity.dart';
import '../../domain/repositories/activity_repository.dart';
import '../datasources/local/activity_local_data_source.dart';
import '../sync/record_codecs.dart';
import '../sync/sync_engine.dart';

class ActivityRepositoryImpl implements ActivityRepository {
  ActivityRepositoryImpl(this._local, this._sync);

  final ActivityLocalDataSource _local;
  final SyncEngine _sync;

  @override
  Future<LearningActivity> getActivity(String userId) =>
      guardStorage(() async => LearningActivity(_local.forUser(userId)));

  @override
  Future<void> addSeconds(String userId, DateTime day, int seconds) =>
      guardStorage(() async {
        await _local.add(userId, day, seconds);
        if (_sync.isFor(userId)) {
          await _sync.put(
            Collections.activity,
            Codec.dayId(day),
            Codec.activity(_local.secondsOn(userId, day)),
          );
        }
      });
}
