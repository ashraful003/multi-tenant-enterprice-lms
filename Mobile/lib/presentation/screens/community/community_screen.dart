import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/errors/error_handler.dart';
import '../../../core/routes/app_routes.dart';
import '../../../core/theme/app_dimensions.dart';
import '../../../core/theme/app_palette.dart';
import '../../../core/utils/snackbar_utils.dart';
import '../../../core/widgets/app_button.dart';
import '../../../core/widgets/app_text_field.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/state_views.dart';
import '../../../domain/entities/discussion_post.dart';
import '../../controllers/community_controller.dart';
import '../home/widgets/home_header.dart';
import 'widgets/discussion_card.dart';

class CommunityScreen extends ConsumerWidget {
  const CommunityScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final posts = ref.watch(visiblePostsProvider);
    final filter = ref.watch(communityFilterProvider).filter;
    final filters = ref.read(communityFilterProvider.notifier);

    return Scaffold(
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _ask(context),
        shape: const StadiumBorder(),
        icon: const Icon(Icons.add_circle_rounded, size: 26),
        label: const Text('Ask Question'),
      ),
      body: SafeArea(
        bottom: false,
        child: RefreshIndicator(
          onRefresh: () async => ref.invalidate(communityControllerProvider),
          child: CustomScrollView(
            slivers: [
              const SliverResponsivePadding(
                top: AppSpacing.xs,
                sliver: SliverToBoxAdapter(child: HomeHeader()),
              ),
              const SliverToBoxAdapter(child: SizedBox(height: AppSpacing.sm)),
              SliverResponsivePadding(
                sliver: SliverToBoxAdapter(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Row(
                        children: [
                          Icon(
                            Icons.people_alt_outlined,
                            size: 34,
                            color: context.palette.textPrimary,
                          ),
                          const SizedBox(width: AppSpacing.sm),
                          Expanded(
                            child: Text(
                              'Community & Discussions',
                              style: context.text.headlineSmall?.copyWith(
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'Ask questions, share ideas, and learn together.',
                        style: context.text.bodyMedium,
                      ),
                      const SizedBox(height: AppSpacing.md),
                      _FilterTabs(
                        selected: filter,
                        onChanged: filters.setFilter,
                      ),
                      const SizedBox(height: AppSpacing.sm),
                      Row(
                        children: [
                          Expanded(
                            child: TextField(
                              onChanged: filters.setQuery,
                              textInputAction: TextInputAction.search,
                              decoration: const InputDecoration(
                                hintText:
                                    'Search discussions, topics or keywords...',
                                prefixIcon: Icon(Icons.search_rounded),
                                isDense: true,
                              ),
                            ),
                          ),
                          const SizedBox(width: AppSpacing.xs),
                          const _FilterButton(),
                        ],
                      ),
                      const SizedBox(height: AppSpacing.md),
                      const _CourseDiscussionBanner(),
                      const SizedBox(height: AppSpacing.md),
                    ],
                  ),
                ),
              ),
              ...posts.when(
                data: (list) => list.isEmpty
                    ? [
                        SliverFillRemaining(
                          hasScrollBody: false,
                          child: EmptyView(
                            icon: Icons.forum_outlined,
                            title: filter == DiscussionFilter.mine
                                ? 'No questions yet'
                                : 'No discussions found',
                            message: filter == DiscussionFilter.mine
                                ? 'Ask your first question and it will appear '
                                      'here.'
                                : 'Try a different search or tab.',
                            actionLabel: filter == DiscussionFilter.mine
                                ? 'Ask Question'
                                : null,
                            onAction: () => _ask(context),
                          ),
                        ),
                      ]
                    : [
                        SliverResponsivePadding(
                          bottom: 96,
                          sliver: SliverList.separated(
                            itemCount: list.length,
                            separatorBuilder: (_, _) =>
                                const SizedBox(height: AppSpacing.sm),
                            itemBuilder: (_, i) =>
                                DiscussionCard(post: list[i]),
                          ),
                        ),
                      ],
                loading: () => [
                  const SliverFillRemaining(child: LoadingView()),
                ],
                error: (e, _) => [
                  SliverFillRemaining(
                    child: ErrorView(
                      error: e,
                      onRetry: () =>
                          ref.invalidate(communityControllerProvider),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _ask(BuildContext context) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (_) => const _AskQuestionSheet(),
    );
  }
}

class _FilterTabs extends StatelessWidget {
  const _FilterTabs({required this.selected, required this.onChanged});

  final DiscussionFilter selected;
  final ValueChanged<DiscussionFilter> onChanged;

  @override
  Widget build(BuildContext context) {
    const labels = {
      DiscussionFilter.all: 'All',
      DiscussionFilter.mine: 'My Questions',
      DiscussionFilter.announcements: 'Announcements',
    };
    final palette = context.palette;
    return Row(
      children: [
        for (final entry in labels.entries) ...[
          if (entry.key != DiscussionFilter.all)
            const SizedBox(width: AppSpacing.xs),
          Expanded(
            flex: entry.key == DiscussionFilter.all ? 2 : 3,
            child: Material(
              color: entry.key == selected
                  ? context.colors.primary
                  : context.colors.surface,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(AppRadius.md),
                side: BorderSide(
                  color: entry.key == selected
                      ? Colors.transparent
                      : palette.border,
                ),
              ),
              child: InkWell(
                borderRadius: BorderRadius.circular(AppRadius.md),
                onTap: () => onChanged(entry.key),
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 11),
                  child: Center(
                    child: Text(
                      entry.value,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: context.text.labelMedium?.copyWith(
                        fontSize: 13,
                        fontWeight: FontWeight.w500,
                        color: entry.key == selected
                            ? Colors.white
                            : palette.textSecondary,
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ],
    );
  }
}

class _CourseDiscussionBanner extends StatelessWidget {
  const _CourseDiscussionBanner();

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    return Material(
      color: palette.errorSoft.withValues(alpha: 0.6),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppRadius.lg),
        side: BorderSide(color: palette.error.withValues(alpha: 0.2)),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.lg),
        onTap: () => context.push(AppRoutes.course('fire-safety-training')),
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.sm),
          child: Row(
            children: [
              Container(
                width: 60,
                height: 60,
                decoration: BoxDecoration(
                  color: palette.error,
                  borderRadius: BorderRadius.circular(AppRadius.md),
                ),
                child: const Icon(
                  Icons.local_fire_department_rounded,
                  color: Colors.white,
                  size: 34,
                ),
              ),
              const SizedBox(width: AppSpacing.sm),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'COURSE DISCUSSION',
                      style: context.text.labelSmall?.copyWith(
                        letterSpacing: 1.4,
                      ),
                    ),
                    Text(
                      'Fire Safety Training',
                      style: context.text.titleMedium,
                    ),
                    Text(
                      'Discuss, ask questions and help each other learn about fire '
                      'safety and workplace preparedness.',
                      style: context.text.bodySmall,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
              const SizedBox(width: AppSpacing.xs),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
                decoration: BoxDecoration(
                  color: palette.primarySoft,
                  borderRadius: BorderRadius.circular(AppRadius.sm),
                ),
                child: Column(
                  children: [
                    Icon(
                      Icons.groups_rounded,
                      size: 18,
                      color: context.colors.primary,
                    ),
                    Text('248', style: context.text.labelMedium),
                    Text('Members', style: context.text.labelSmall),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _AskQuestionSheet extends ConsumerStatefulWidget {
  const _AskQuestionSheet();

  @override
  ConsumerState<_AskQuestionSheet> createState() => _AskQuestionSheetState();
}

class _AskQuestionSheetState extends ConsumerState<_AskQuestionSheet> {
  final _title = TextEditingController();
  final _body = TextEditingController();
  final _tag = TextEditingController();
  bool _posting = false;

  @override
  void dispose() {
    _title.dispose();
    _body.dispose();
    _tag.dispose();
    super.dispose();
  }

  Future<void> _post() async {
    setState(() => _posting = true);
    try {
      await ref
          .read(communityControllerProvider.notifier)
          .ask(title: _title.text, body: _body.text, tag: _tag.text);
      if (!mounted) return;
      Navigator.pop(context);
      context.showSnack('Your question was posted', type: SnackType.success);
    } catch (e) {
      if (mounted) {
        context.showSnack(messageFromError(e), type: SnackType.error);
      }
    } finally {
      if (mounted) setState(() => _posting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.only(
        left: AppSpacing.lg,
        right: AppSpacing.lg,
        bottom: MediaQuery.viewInsetsOf(context).bottom + AppSpacing.lg,
      ),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text('Ask a Question', style: context.text.titleLarge),
            const SizedBox(height: AppSpacing.md),
            AppTextField(
              label: 'Your question',
              hint: 'e.g. How do I prepare for the SQL quiz?',
              controller: _title,
              isRequired: true,
              textCapitalization: TextCapitalization.sentences,
            ),
            const SizedBox(height: AppSpacing.md),
            AppTextField(
              label: 'Details',
              hint: 'Add context so others can help',
              controller: _body,
              maxLines: 4,
              textCapitalization: TextCapitalization.sentences,
            ),
            const SizedBox(height: AppSpacing.md),
            AppTextField(
              label: 'Topic',
              hint: 'e.g. Flutter App Development',
              controller: _tag,
              prefixIcon: Icons.sell_outlined,
            ),
            const SizedBox(height: AppSpacing.lg),
            AppButton(
              label: 'Post Question',
              icon: Icons.send_rounded,
              isLoading: _posting,
              onPressed: _post,
            ),
          ],
        ),
      ),
    );
  }
}

class _FilterButton extends ConsumerWidget {
  const _FilterButton();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final palette = context.palette;
    final active = ref.watch(
      communityFilterProvider.select((f) => f.isCustomised),
    );
    return SizedBox.square(
      dimension: 48,
      child: Material(
        color: active ? palette.primarySoft : context.colors.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadius.md),
          side: BorderSide(
            color: active ? context.colors.primary : palette.border,
          ),
        ),
        child: InkWell(
          borderRadius: BorderRadius.circular(AppRadius.md),
          onTap: () => showModalBottomSheet<void>(
            context: context,
            showDragHandle: true,
            isScrollControlled: true,
            builder: (_) => const _FilterSheet(),
          ),
          child: Badge(
            isLabelVisible: active,
            smallSize: 8,
            alignment: const AlignmentDirectional(0.55, -0.55),
            backgroundColor: context.colors.primary,
            child: Center(
              child: Icon(
                Icons.tune_rounded,
                color: active ? context.colors.primary : palette.textSecondary,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _FilterSheet extends ConsumerStatefulWidget {
  const _FilterSheet();

  @override
  ConsumerState<_FilterSheet> createState() => _FilterSheetState();
}

class _FilterSheetState extends ConsumerState<_FilterSheet> {
  late DiscussionSort _sort = ref.read(communityFilterProvider).sort;
  late String? _tag = ref.read(communityFilterProvider).tag;

  static const _sortLabels = {
    DiscussionSort.newest: 'Newest',
    DiscussionSort.mostReplies: 'Most Replies',
    DiscussionSort.mostLiked: 'Most Liked',
    DiscussionSort.unanswered: 'Unanswered',
  };

  @override
  Widget build(BuildContext context) {
    final tags = ref.watch(communityTagsProvider);
    Widget chip(String label, bool selected, VoidCallback onTap) => ChoiceChip(
      label: Text(label),
      selected: selected,
      onSelected: (_) => onTap(),
    );

    return SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(
          AppSpacing.page,
          0,
          AppSpacing.page,
          AppSpacing.lg,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text('Filter Discussions', style: context.text.titleLarge),
            const SizedBox(height: AppSpacing.md),
            Text('Sort by', style: context.text.titleSmall),
            const SizedBox(height: AppSpacing.xs),
            Wrap(
              spacing: AppSpacing.xs,
              runSpacing: AppSpacing.xs,
              children: [
                for (final e in _sortLabels.entries)
                  chip(
                    e.value,
                    _sort == e.key,
                    () => setState(() => _sort = e.key),
                  ),
              ],
            ),
            const SizedBox(height: AppSpacing.md),
            Text('Topic', style: context.text.titleSmall),
            const SizedBox(height: AppSpacing.xs),
            Wrap(
              spacing: AppSpacing.xs,
              runSpacing: AppSpacing.xs,
              children: [
                chip(
                  'All Topics',
                  _tag == null,
                  () => setState(() => _tag = null),
                ),
                for (final t in tags)
                  chip(t, _tag == t, () => setState(() => _tag = t)),
              ],
            ),
            const SizedBox(height: AppSpacing.lg),
            Row(
              children: [
                Expanded(
                  child: AppButton(
                    label: 'Reset',
                    variant: AppButtonVariant.outline,
                    onPressed: () {
                      ref
                          .read(communityFilterProvider.notifier)
                          .setSortAndTag(DiscussionSort.newest, null);
                      Navigator.pop(context);
                    },
                  ),
                ),
                const SizedBox(width: AppSpacing.sm),
                Expanded(
                  child: AppButton(
                    label: 'Apply',
                    onPressed: () {
                      ref
                          .read(communityFilterProvider.notifier)
                          .setSortAndTag(_sort, _tag);
                      Navigator.pop(context);
                    },
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
