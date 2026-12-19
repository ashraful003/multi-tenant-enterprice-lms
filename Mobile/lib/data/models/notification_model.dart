import 'package:hive/hive.dart';

import '../../core/constants/app_constants.dart';
import '../../domain/entities/app_notification.dart';
import 'hive_fields.dart';

class NotificationModel extends AppNotification {
  const NotificationModel({
    required super.id,
    required super.userId,
    required super.title,
    required super.message,
    required super.type,
    required super.createdAt,
    super.isRead,
    super.courseId,
  });

  factory NotificationModel.fromEntity(AppNotification n) =>
      n is NotificationModel
      ? n
      : NotificationModel(
          id: n.id,
          userId: n.userId,
          title: n.title,
          message: n.message,
          type: n.type,
          createdAt: n.createdAt,
          isRead: n.isRead,
          courseId: n.courseId,
        );
}

class NotificationModelAdapter extends TypeAdapter<NotificationModel> {
  @override
  final int typeId = HiveTypeIds.notification;

  @override
  NotificationModel read(BinaryReader reader) {
    final f = reader.readFields();
    final type = f.integer(4).clamp(0, NotificationType.values.length - 1);
    return NotificationModel(
      id: f.str(0),
      userId: f.str(1),
      title: f.str(2),
      message: f.str(3),
      type: NotificationType.values[type],
      createdAt: f.date(5),
      isRead: f.boolean(6),
      courseId: f.strOrNull(7),
    );
  }

  @override
  void write(BinaryWriter writer, NotificationModel n) {
    writer.writeFields({
      0: n.id,
      1: n.userId,
      2: n.title,
      3: n.message,
      4: n.type.index,
      5: n.createdAt,
      6: n.isRead,
      7: n.courseId,
    });
  }
}
