import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../domain/entities/app_notification.dart';
import '../providers/usecase_providers.dart';
import 'auth_controller.dart';

class NotificationsController extends AsyncNotifier<List<AppNotification>> {
  @override
  Future<List<AppNotification>> build() async {
    final userId = ref.watch(currentUserIdProvider);
    if (userId == null) return const [];
    return ref.read(getNotificationsProvider)(userId);
  }

  Future<void> markRead(String id) async {
    final list = state.value ?? const [];
    state = AsyncData([
      for (final n in list) n.id == id ? n.copyWith(isRead: true) : n,
    ]);
    await ref.read(markNotificationReadProvider)(id);
  }

  Future<void> markAllRead() async {
    final userId = ref.read(currentUserIdProvider);
    if (userId == null) return;
    final list = state.value ?? const [];
    state = AsyncData([for (final n in list) n.copyWith(isRead: true)]);
    await ref.read(markAllNotificationsReadProvider)(userId);
  }

  Future<void> delete(String id) async {
    final list = state.value ?? const [];
    state = AsyncData(list.where((n) => n.id != id).toList());
    await ref.read(deleteNotificationProvider)(id);
  }
}

final notificationsControllerProvider =
    AsyncNotifierProvider<NotificationsController, List<AppNotification>>(
      NotificationsController.new,
    );

final unreadNotificationCountProvider = Provider<int>(
  (ref) => ref.watch(
    notificationsControllerProvider.select(
      (s) => s.value?.where((n) => !n.isRead).length ?? 0,
    ),
  ),
);
