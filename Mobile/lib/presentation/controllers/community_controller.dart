import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/errors/failures.dart';
import '../../domain/entities/discussion_post.dart';
import '../../domain/usecases/community_usecases.dart';
import '../providers/usecase_providers.dart';
import 'auth_controller.dart';

class CommunityController extends AsyncNotifier<List<DiscussionPost>> {
  @override
  Future<List<DiscussionPost>> build() => ref.read(getDiscussionsProvider)();

  Future<void> toggleLike(String postId) async {
    final userId = ref.read(currentUserIdProvider);
    if (userId == null) throw const AuthFailure('Please sign in again.');
    final updated = await ref.read(togglePostLikeProvider)(postId, userId);
    state = AsyncData([
      for (final p in state.value ?? const <DiscussionPost>[])
        p.id == postId ? updated : p,
    ]);
  }

  Future<void> ask({
    required String title,
    required String body,
    String? tag,
  }) async {
    final user = ref.read(currentUserProvider);
    if (user == null) throw const AuthFailure('Please sign in again.');
    final post = await ref.read(askQuestionProvider)(
      user: user,
      title: title,
      body: body,
      tag: tag,
    );
    state = AsyncData([post, ...?state.value]);
  }
}

final communityControllerProvider =
    AsyncNotifierProvider<CommunityController, List<DiscussionPost>>(
      CommunityController.new,
    );

class CommunityFilters {
  const CommunityFilters({
    this.filter = DiscussionFilter.all,
    this.query = '',
    this.sort = DiscussionSort.newest,
    this.tag,
  });

  final DiscussionFilter filter;
  final String query;
  final DiscussionSort sort;

  final String? tag;

  bool get isCustomised => sort != DiscussionSort.newest || tag != null;

  CommunityFilters copyWith({
    DiscussionFilter? filter,
    String? query,
    DiscussionSort? sort,
    String? Function()? tag,
  }) {
    return CommunityFilters(
      filter: filter ?? this.filter,
      query: query ?? this.query,
      sort: sort ?? this.sort,
      tag: tag == null ? this.tag : tag(),
    );
  }
}

class CommunityFilterController extends Notifier<CommunityFilters> {
  @override
  CommunityFilters build() => const CommunityFilters();

  void setFilter(DiscussionFilter filter) =>
      state = state.copyWith(filter: filter);

  void setQuery(String query) => state = state.copyWith(query: query);

  void setSortAndTag(DiscussionSort sort, String? tag) =>
      state = state.copyWith(sort: sort, tag: () => tag);
}

final communityFilterProvider =
    NotifierProvider<CommunityFilterController, CommunityFilters>(
      CommunityFilterController.new,
    );

final communityTagsProvider = Provider<List<String>>((ref) {
  final posts = ref.watch(communityControllerProvider).value ?? const [];
  return {for (final p in posts) ...p.tags}.toList()..sort();
});

final visiblePostsProvider = Provider<AsyncValue<List<DiscussionPost>>>((ref) {
  final f = ref.watch(communityFilterProvider);
  final userId = ref.watch(currentUserIdProvider) ?? '';
  return ref
      .watch(communityControllerProvider)
      .whenData(
        (posts) => GetDiscussions.apply(
          posts,
          filter: f.filter,
          userId: userId,
          query: f.query,
          sort: f.sort,
          tag: f.tag,
        ),
      );
});
