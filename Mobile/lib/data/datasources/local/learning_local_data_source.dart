import '../../../core/errors/exceptions.dart';
import '../../../core/utils/id_generator.dart';
import '../../models/bookmark_model.dart';
import '../../models/certificate_model.dart';
import '../../models/course_progress_model.dart';
import 'hive_database.dart';

class ProgressLocalDataSource {
  ProgressLocalDataSource(this._db);

  final HiveDatabase _db;

  List<CourseProgressModel> getAll(String userId) =>
      _db.progress.values.where((p) => p.userId == userId).toList();

  CourseProgressModel? get(String userId, String courseId) =>
      _db.progress.get(IdGenerator.composite(userId, courseId));

  Future<void> save(CourseProgressModel progress) async {
    try {
      await _db.progress.put(progress.id, progress);
    } catch (e) {
      throw LocalStorageException('Could not save your progress.', e);
    }
  }

  Future<void> delete(String userId, String courseId) =>
      _db.progress.delete(IdGenerator.composite(userId, courseId));
}

class BookmarkLocalDataSource {
  BookmarkLocalDataSource(this._db);

  final HiveDatabase _db;

  List<BookmarkModel> getAll(String userId) =>
      _db.bookmarks.values.where((b) => b.userId == userId).toList();

  bool exists(String userId, String courseId) =>
      _db.bookmarks.containsKey(IdGenerator.composite(userId, courseId));

  Future<void> add(String userId, String courseId) async {
    final id = IdGenerator.composite(userId, courseId);
    try {
      await _db.bookmarks.put(
        id,
        BookmarkModel(
          id: id,
          userId: userId,
          courseId: courseId,
          createdAt: DateTime.now(),
        ),
      );
    } catch (e) {
      throw LocalStorageException('Could not save the bookmark.', e);
    }
  }

  Future<void> remove(String userId, String courseId) =>
      _db.bookmarks.delete(IdGenerator.composite(userId, courseId));
}

class CertificateLocalDataSource {
  CertificateLocalDataSource(this._db);

  final HiveDatabase _db;

  List<CertificateModel> getAll(String userId) =>
      _db.certificates.values.where((c) => c.userId == userId).toList();

  CertificateModel? get(String id) => _db.certificates.get(id);

  CertificateModel? forCourse(String userId, String courseId) => _db
      .certificates
      .values
      .where((c) => c.userId == userId && c.courseId == courseId)
      .firstOrNull;

  Future<void> save(CertificateModel certificate) async {
    try {
      await _db.certificates.put(certificate.id, certificate);
    } catch (e) {
      throw LocalStorageException('Could not save the certificate.', e);
    }
  }
}
