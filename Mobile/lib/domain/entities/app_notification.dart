import 'package:equatable/equatable.dart';

enum NotificationType {
  newCourse,
  reminder,
  lessonCompleted,
  certificate,
  system,
}

class AppNotification extends Equatable {
  const AppNotification({
    required this.id,
    required this.userId,
    required this.title,
    required this.message,
    required this.type,
    required this.createdAt,
    this.isRead = false,
    this.courseId,
  });

  final String id;
  final String userId;
  final String title;
  final String message;
  final NotificationType type;
  final DateTime createdAt;
  final bool isRead;
  final String? courseId;

  AppNotification copyWith({bool? isRead}) => AppNotification(
    id: id,
    userId: userId,
    title: title,
    message: message,
    type: type,
    createdAt: createdAt,
    courseId: courseId,
    isRead: isRead ?? this.isRead,
  );

  @override
  List<Object?> get props => [
    id,
    userId,
    title,
    message,
    type,
    createdAt,
    isRead,
    courseId,
  ];
}
