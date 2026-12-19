import '../entities/course.dart';
import '../repositories/bookmark_repository.dart';
import '../repositories/course_repository.dart';

class GetBookmarkIds {
  const GetBookmarkIds(this._repo);
  final BookmarkRepository _repo;

  Future<Set<String>> call(String userId) async {
    final list = await _repo.getBookmarks(userId);
    return list.map((b) => b.courseId).toSet();
  }
}

class GetBookmarkedCourses {
  const GetBookmarkedCourses(this._bookmarks, this._courses);
  final BookmarkRepository _bookmarks;
  final CourseRepository _courses;

  Future<List<Course>> call(String userId) async {
    final bookmarks = await _bookmarks.getBookmarks(userId)
      ..sort((a, b) => b.createdAt.compareTo(a.createdAt));
    final result = <Course>[];
    for (final b in bookmarks) {
      final course = await _courses.getCourseById(b.courseId);
      if (course != null) result.add(course);
    }
    return result;
  }
}

class BookmarkCourse {
  const BookmarkCourse(this._repo);
  final BookmarkRepository _repo;

  Future<void> call(String userId, String courseId) =>
      _repo.addBookmark(userId, courseId);
}

class RemoveBookmark {
  const RemoveBookmark(this._repo);
  final BookmarkRepository _repo;

  Future<void> call(String userId, String courseId) =>
      _repo.removeBookmark(userId, courseId);
}

class ToggleBookmark {
  const ToggleBookmark(this._repo);
  final BookmarkRepository _repo;

  Future<bool> call(String userId, String courseId) async {
    final exists = await _repo.isBookmarked(userId, courseId);
    if (exists) {
      await _repo.removeBookmark(userId, courseId);
    } else {
      await _repo.addBookmark(userId, courseId);
    }
    return !exists;
  }
}
