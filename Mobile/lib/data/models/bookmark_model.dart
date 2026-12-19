import 'package:hive/hive.dart';

import '../../core/constants/app_constants.dart';
import '../../domain/entities/bookmark.dart';
import 'hive_fields.dart';

class BookmarkModel extends Bookmark {
  const BookmarkModel({
    required super.id,
    required super.userId,
    required super.courseId,
    required super.createdAt,
  });
}

class BookmarkModelAdapter extends TypeAdapter<BookmarkModel> {
  @override
  final int typeId = HiveTypeIds.bookmark;

  @override
  BookmarkModel read(BinaryReader reader) {
    final f = reader.readFields();
    return BookmarkModel(
      id: f.str(0),
      userId: f.str(1),
      courseId: f.str(2),
      createdAt: f.date(3),
    );
  }

  @override
  void write(BinaryWriter writer, BookmarkModel b) {
    writer.writeFields({0: b.id, 1: b.userId, 2: b.courseId, 3: b.createdAt});
  }
}
