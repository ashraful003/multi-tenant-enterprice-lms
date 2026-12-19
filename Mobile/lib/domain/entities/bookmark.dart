import 'package:equatable/equatable.dart';

class Bookmark extends Equatable {
  const Bookmark({
    required this.id,
    required this.userId,
    required this.courseId,
    required this.createdAt,
  });

  final String id;
  final String userId;
  final String courseId;
  final DateTime createdAt;

  @override
  List<Object?> get props => [id, userId, courseId, createdAt];
}
