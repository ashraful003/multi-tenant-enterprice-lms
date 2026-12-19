import '../../core/errors/failures.dart';
import '../../core/utils/id_generator.dart';
import '../entities/discussion_post.dart';
import '../entities/user.dart';
import '../repositories/community_repository.dart';

class GetDiscussions {
  const GetDiscussions(this._repo);
  final CommunityRepository _repo;

  Future<List<DiscussionPost>> call() async {
    final posts = await _repo.getPosts();
    posts.sort((a, b) => b.createdAt.compareTo(a.createdAt));
    return posts;
  }

  static List<DiscussionPost> apply(
    List<DiscussionPost> posts, {
    required DiscussionFilter filter,
    required String userId,
    String query = '',
    DiscussionSort sort = DiscussionSort.newest,
    String? tag,
  }) {
    final q = query.trim().toLowerCase();
    final result = posts.where((p) {
      if (tag != null && !p.tags.contains(tag)) return false;
      if (sort == DiscussionSort.unanswered &&
          (p.isAnswered || p.isAnnouncement)) {
        return false;
      }
      final matchesFilter = switch (filter) {
        DiscussionFilter.all => true,
        DiscussionFilter.mine => p.authorId == userId,
        DiscussionFilter.announcements => p.isAnnouncement,
      };
      if (!matchesFilter) return false;
      if (q.isEmpty) return true;
      return p.title.toLowerCase().contains(q) ||
          p.body.toLowerCase().contains(q) ||
          p.tags.any((t) => t.toLowerCase().contains(q));
    }).toList();
    switch (sort) {
      case DiscussionSort.mostReplies:
        result.sort((a, b) => b.replyCount.compareTo(a.replyCount));
      case DiscussionSort.mostLiked:
        result.sort((a, b) => b.likeCount.compareTo(a.likeCount));
      case DiscussionSort.newest || DiscussionSort.unanswered:
        result.sort((a, b) => b.createdAt.compareTo(a.createdAt));
    }
    return result;
  }
}

class AskQuestion {
  const AskQuestion(this._repo);
  final CommunityRepository _repo;

  Future<DiscussionPost> call({
    required AppUser user,
    required String title,
    required String body,
    String? tag,
  }) async {
    final t = title.trim();
    if (t.length < 8) {
      throw const ValidationFailure(
        'Please write a clear question (at least 8 characters).',
      );
    }
    final post = DiscussionPost(
      id: IdGenerator.generate('post'),
      authorId: user.id,
      authorName: user.fullName,
      avatarColorIndex: user.avatarColorIndex,
      title: t.endsWith('?') ? t : '$t?',
      body: body.trim(),
      createdAt: DateTime.now(),
      tags: [if (tag != null && tag.trim().isNotEmpty) tag.trim()],
    );
    return _repo.savePost(post);
  }
}

class TogglePostLike {
  const TogglePostLike(this._repo);
  final CommunityRepository _repo;

  Future<DiscussionPost> call(String postId, String userId) async {
    final post = await _repo.getPost(postId);
    if (post == null) throw const NotFoundFailure('This post was removed.');
    final liked = post.isLikedBy(userId);
    final updated = post.copyWith(
      likedBy: liked
          ? post.likedBy.where((id) => id != userId).toList()
          : [...post.likedBy, userId],
    );
    return _repo.savePost(updated);
  }
}
