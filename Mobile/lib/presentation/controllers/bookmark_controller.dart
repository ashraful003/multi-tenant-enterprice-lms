import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/errors/failures.dart';
import '../../domain/entities/course.dart';
import '../providers/usecase_providers.dart';
import 'auth_controller.dart';

class BookmarkController extends AsyncNotifier<Set<String>> {
  @override
  Future<Set<String>> build() async {
    final userId = ref.watch(currentUserIdProvider);
    if (userId == null) return <String>{};
    return ref.read(getBookmarkIdsProvider)(userId);
  }

  Future<bool> toggle(String courseId) async {
    final userId = ref.read(currentUserIdProvider);
    if (userId == null) throw const AuthFailure('Please sign in to continue.');

    final previous = state.value ?? <String>{};
    final willBookmark = !previous.contains(courseId);
    state = AsyncData(
      willBookmark
          ? {...previous, courseId}
          : ({...previous}..remove(courseId)),
    );
    try {
      if (willBookmark) {
        await ref.read(bookmarkCourseProvider)(userId, courseId);
      } else {
        await ref.read(removeBookmarkProvider)(userId, courseId);
      }
      return willBookmark;
    } catch (_) {
      state = AsyncData(previous);
      rethrow;
    }
  }
}

final bookmarkControllerProvider =
    AsyncNotifierProvider<BookmarkController, Set<String>>(
      BookmarkController.new,
    );

final isBookmarkedProvider = Provider.family<bool, String>(
  (ref, courseId) => ref.watch(
    bookmarkControllerProvider.select(
      (s) => s.value?.contains(courseId) ?? false,
    ),
  ),
);

final bookmarkedCoursesProvider = FutureProvider<List<Course>>((ref) async {
  await ref.watch(bookmarkControllerProvider.future);
  final userId = ref.watch(currentUserIdProvider);
  if (userId == null) return const [];
  return ref.read(getBookmarkedCoursesProvider)(userId);
});
