import '../../../core/errors/exceptions.dart';
import '../../models/notification_model.dart';
import 'hive_database.dart';

class NotificationLocalDataSource {
  NotificationLocalDataSource(this._db);

  final HiveDatabase _db;

  List<NotificationModel> getAll(String userId) =>
      _db.notifications.values.where((n) => n.userId == userId).toList();

  NotificationModel? get(String id) => _db.notifications.get(id);

  Future<void> save(NotificationModel notification) async {
    try {
      await _db.notifications.put(notification.id, notification);
    } catch (e) {
      throw LocalStorageException('Could not save the notification.', e);
    }
  }

  Future<void> saveAll(List<NotificationModel> list) =>
      _db.notifications.putAll({for (final n in list) n.id: n});

  Future<void> delete(String id) => _db.notifications.delete(id);
}
