import 'package:equatable/equatable.dart';

enum PostType { question, announcement }

enum DiscussionFilter { all, mine, announcements }

enum DiscussionSort { newest, mostReplies, mostLiked, unanswered }

class DiscussionPost extends Equatable {
  const DiscussionPost({
    required this.id,
    required this.authorId,
    required this.authorName,
    required this.title,
    required this.body,
    required this.createdAt,
    this.type = PostType.question,
    this.avatarColorIndex = 0,
    this.tags = const [],
    this.courseId,
    this.isAnswered = false,
    this.replyCount = 0,
    this.likedBy = const [],
    this.baseLikes = 0,
  });

  final String id;
  final String authorId;
  final String authorName;
  final String title;
  final String body;
  final DateTime createdAt;
  final PostType type;
  final int avatarColorIndex;
  final List<String> tags;
  final String? courseId;
  final bool isAnswered;
  final int replyCount;

  final List<String> likedBy;

  final int baseLikes;

  int get likeCount => baseLikes + likedBy.length;
  bool isLikedBy(String userId) => likedBy.contains(userId);

  bool get isAnnouncement => type == PostType.announcement;

  bool isNew(DateTime now) =>
      !isAnswered && !isAnnouncement && now.difference(createdAt).inHours < 24;

  bool get isTrending => likeCount >= 20 && replyCount >= 15;

  DiscussionPost copyWith({List<String>? likedBy, bool? isAnswered}) {
    return DiscussionPost(
      id: id,
      authorId: authorId,
      authorName: authorName,
      title: title,
      body: body,
      createdAt: createdAt,
      type: type,
      avatarColorIndex: avatarColorIndex,
      tags: tags,
      courseId: courseId,
      isAnswered: isAnswered ?? this.isAnswered,
      replyCount: replyCount,
      likedBy: likedBy ?? this.likedBy,
      baseLikes: baseLikes,
    );
  }

  @override
  List<Object?> get props => [
    id,
    authorId,
    authorName,
    title,
    body,
    createdAt,
    type,
    avatarColorIndex,
    tags,
    courseId,
    isAnswered,
    replyCount,
    likedBy,
    baseLikes,
  ];
}
