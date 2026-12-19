import '../../core/errors/error_handler.dart';
import '../../core/errors/failures.dart';
import '../../domain/entities/discussion_post.dart';
import '../../domain/repositories/community_repository.dart';
import '../datasources/local/community_local_data_source.dart';
import '../datasources/remote/api_client.dart';
import '../models/discussion_post_model.dart';

/// The community is shared by everyone in an organization, so it lives on the server only: the phone shows the
/// last list it loaded when offline, but asking a question or liking a post needs a connection.
class CommunityRepositoryImpl implements CommunityRepository {
  CommunityRepositoryImpl(this._local, this._api);

  final CommunityLocalDataSource _local;
  final ApiClient _api;

  @override
  Future<List<DiscussionPost>> getPosts() => guardStorage(() async {
    try {
      final data = await _api.get('/community/posts');
      final items = (data is Map ? data['items'] : null) as List? ?? const [];
      final posts = [
        for (final raw in items)
          if (raw is Map) _fromServer(raw.cast<String, dynamic>()),
      ];
      await _local.replaceAll(posts);
      return posts;
    } on ApiException {
      // offline, or not in an organization yet: show what was loaded last time
      return _local.getAll();
    }
  });

  @override
  Future<DiscussionPost?> getPost(String id) =>
      guardStorage(() async => _local.get(id));

  @override
  Future<DiscussionPost> savePost(DiscussionPost post) => guardApi(() async {
    final existing = _local.get(post.id);

    // a new post
    if (existing == null) {
      final data = await _api.post(
        '/community/posts',
        body: {
          'title': post.title,
          'body': post.body,
          'type': post.type.name,
          'tags': post.tags,
          'courseId': ?post.courseId,
        },
      );
      return _store(data);
    }

    // a change to a post that is already on the server
    Object? latest;
    final liked = {...post.likedBy}.difference({...existing.likedBy});
    final unliked = {...existing.likedBy}.difference({...post.likedBy});
    for (final _ in liked) {
      latest = await _api.post(
        '/community/posts/${post.id}/like',
        body: {'liked': true},
      );
    }
    for (final _ in unliked) {
      latest = await _api.post(
        '/community/posts/${post.id}/like',
        body: {'liked': false},
      );
    }
    if (post.isAnswered != existing.isAnswered) {
      latest = await _api.patch(
        '/community/posts/${post.id}',
        body: {'isAnswered': post.isAnswered},
      );
    }
    return latest == null ? existing : _store(latest);
  });

  Future<DiscussionPost> _store(Object? data) async {
    final raw = (data is Map ? data['post'] : null) as Map?;
    if (raw == null) throw const UnexpectedFailure();
    final saved = _fromServer(raw.cast<String, dynamic>());
    await _local.save(saved);
    return saved;
  }

  DiscussionPostModel _fromServer(Map<String, dynamic> j) {
    final authorId = j['authorId'] as String? ?? '';
    return DiscussionPostModel(
      id: j['id'] as String,
      authorId: authorId,
      authorName: j['authorName'] as String? ?? '',
      title: j['title'] as String? ?? '',
      body: j['body'] as String? ?? '',
      createdAt:
          DateTime.tryParse(j['createdAt']?.toString() ?? '')?.toLocal() ??
          DateTime.now(),
      type: j['type'] == 'announcement'
          ? PostType.announcement
          : PostType.question,
      avatarColorIndex: authorId.hashCode.abs() % 6,
      tags: [for (final t in (j['tags'] as List? ?? const [])) t.toString()],
      courseId: j['courseId'] as String?,
      isAnswered: j['isAnswered'] == true,
      replyCount: (j['replyCount'] as num?)?.toInt() ?? 0,
      likedBy: [
        for (final u in (j['likedBy'] as List? ?? const [])) u.toString(),
      ],
    );
  }
}
