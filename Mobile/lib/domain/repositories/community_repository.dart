import '../entities/discussion_post.dart';

abstract class CommunityRepository {
  Future<List<DiscussionPost>> getPosts();
  Future<DiscussionPost?> getPost(String id);

  /// Stores the post on the server and returns it as the server holds it (a new post gets its real id).
  Future<DiscussionPost> savePost(DiscussionPost post);
}
