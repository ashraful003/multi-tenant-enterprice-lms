import 'package:hive/hive.dart';

import '../../core/constants/app_constants.dart';
import '../../domain/entities/discussion_post.dart';
import 'hive_fields.dart';

class DiscussionPostModel extends DiscussionPost {
  const DiscussionPostModel({
    required super.id,
    required super.authorId,
    required super.authorName,
    required super.title,
    required super.body,
    required super.createdAt,
    super.type,
    super.avatarColorIndex,
    super.tags,
    super.courseId,
    super.isAnswered,
    super.replyCount,
    super.likedBy,
    super.baseLikes,
  });

  factory DiscussionPostModel.fromEntity(DiscussionPost p) =>
      p is DiscussionPostModel
      ? p
      : DiscussionPostModel(
          id: p.id,
          authorId: p.authorId,
          authorName: p.authorName,
          title: p.title,
          body: p.body,
          createdAt: p.createdAt,
          type: p.type,
          avatarColorIndex: p.avatarColorIndex,
          tags: p.tags,
          courseId: p.courseId,
          isAnswered: p.isAnswered,
          replyCount: p.replyCount,
          likedBy: p.likedBy,
          baseLikes: p.baseLikes,
        );
}

class DiscussionPostModelAdapter extends TypeAdapter<DiscussionPostModel> {
  @override
  final int typeId = HiveTypeIds.discussionPost;

  @override
  DiscussionPostModel read(BinaryReader reader) {
    final f = reader.readFields();
    final type = f.integer(6).clamp(0, PostType.values.length - 1);
    return DiscussionPostModel(
      id: f.str(0),
      authorId: f.str(1),
      authorName: f.str(2),
      title: f.str(3),
      body: f.str(4),
      createdAt: f.date(5),
      type: PostType.values[type],
      avatarColorIndex: f.integer(7),
      tags: f.strings(8),
      courseId: f.strOrNull(9),
      isAnswered: f.boolean(10),
      replyCount: f.integer(11),
      likedBy: f.strings(12),
      baseLikes: f.integer(13),
    );
  }

  @override
  void write(BinaryWriter writer, DiscussionPostModel p) {
    writer.writeFields({
      0: p.id,
      1: p.authorId,
      2: p.authorName,
      3: p.title,
      4: p.body,
      5: p.createdAt,
      6: p.type.index,
      7: p.avatarColorIndex,
      8: p.tags,
      9: p.courseId,
      10: p.isAnswered,
      11: p.replyCount,
      12: p.likedBy,
      13: p.baseLikes,
    });
  }
}
