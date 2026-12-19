import '../entities/bookmark.dart';

abstract class BookmarkRepository {
  Future<List<Bookmark>> getBookmarks(String userId);
  Future<bool> isBookmarked(String userId, String courseId);
  Future<void> addBookmark(String userId, String courseId);
  Future<void> removeBookmark(String userId, String courseId);
}
