import '../entities/app_notification.dart';
import '../repositories/notification_repository.dart';

class GetNotifications {
  const GetNotifications(this._repo);
  final NotificationRepository _repo;

  Future<List<AppNotification>> call(String userId) async {
    final list = await _repo.getNotifications(userId);
    list.sort((a, b) => b.createdAt.compareTo(a.createdAt));
    return list;
  }
}

class MarkNotificationRead {
  const MarkNotificationRead(this._repo);
  final NotificationRepository _repo;

  Future<void> call(String id) => _repo.markAsRead(id);
}

class MarkAllNotificationsRead {
  const MarkAllNotificationsRead(this._repo);
  final NotificationRepository _repo;

  Future<void> call(String userId) => _repo.markAllAsRead(userId);
}

class DeleteNotification {
  const DeleteNotification(this._repo);
  final NotificationRepository _repo;

  Future<void> call(String id) => _repo.deleteNotification(id);
}
