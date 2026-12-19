import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/theme/app_dimensions.dart';
import '../../../core/theme/app_palette.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/state_views.dart';
import '../../../domain/entities/course_query.dart';
import '../../controllers/course_query_controller.dart';
import '../../providers/course_providers.dart';
import '../../widgets/app_header.dart';
import 'widgets/course_filters.dart';
import 'widgets/course_results.dart';

class CoursesScreen extends ConsumerStatefulWidget {
  const CoursesScreen({super.key});

  @override
  ConsumerState<CoursesScreen> createState() => _CoursesScreenState();
}

class _CoursesScreenState extends ConsumerState<CoursesScreen> {
  late final TextEditingController _search;
  Timer? _debounce;

  @override
  void initState() {
    super.initState();
    _search = TextEditingController(text: ref.read(courseQueryProvider).search);
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _search.dispose();
    super.dispose();
  }

  void _onSearchChanged(String value) {
    setState(() {});
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 250), () {
      ref.read(courseQueryProvider.notifier).setSearch(value);
    });
  }

  void _clearAll() {
    _search.clear();
    ref.read(courseQueryProvider.notifier).reset();
  }

  @override
  Widget build(BuildContext context) {
    final results = ref.watch(filteredCoursesProvider);
    final query = ref.watch(courseQueryProvider);

    return Scaffold(
      appBar: const SimpleAppBar(),
      body: SafeArea(
        bottom: false,
        child: CustomScrollView(
          keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
          slivers: [
            const SliverResponsivePadding(
              sliver: SliverToBoxAdapter(
                child: PageTitle(
                  title: 'Explore Courses',
                  subtitle: 'Find the right training for your next step.',
                ),
              ),
            ),
            SliverResponsivePadding(
              sliver: SliverToBoxAdapter(
                child: Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _search,
                        onChanged: _onSearchChanged,
                        textInputAction: TextInputAction.search,
                        decoration: InputDecoration(
                          hintText: 'Search courses, skills or instructors',
                          prefixIcon: const Icon(Icons.search_rounded),
                          suffixIcon: _search.text.isEmpty
                              ? null
                              : IconButton(
                                  tooltip: 'Clear search',
                                  icon: const Icon(Icons.close_rounded),
                                  onPressed: () {
                                    _search.clear();
                                    _onSearchChanged('');
                                  },
                                ),
                        ),
                      ),
                    ),
                    const SizedBox(width: AppSpacing.xs),
                    SortButton(
                      value: query.sort,
                      onChanged: ref.read(courseQueryProvider.notifier).setSort,
                    ),
                  ],
                ),
              ),
            ),
            const SliverToBoxAdapter(child: SizedBox(height: AppSpacing.sm)),
            const SliverToBoxAdapter(child: CategoryFilterChips()),
            const SliverToBoxAdapter(child: SizedBox(height: AppSpacing.xs)),
            const SliverToBoxAdapter(child: DifficultyFilterChips()),
            SliverResponsivePadding(
              top: AppSpacing.sm,
              sliver: SliverToBoxAdapter(
                child: _ResultsHeader(
                  count: results.value?.length,
                  query: query,
                  onClear: _clearAll,
                ),
              ),
            ),
            ...switch (results) {
              AsyncData(:final value) when value.isEmpty => [
                SliverFillRemaining(
                  hasScrollBody: false,
                  child: EmptyView(
                    icon: Icons.search_off_rounded,
                    title: 'No courses found',
                    message:
                        'Try a different keyword or remove some filters to '
                        'see more courses.',
                    actionLabel: 'Clear filters',
                    onAction: _clearAll,
                  ),
                ),
              ],
              AsyncData(:final value) => [CourseResultsSliver(courses: value)],
              AsyncError(:final error) => [
                SliverFillRemaining(
                  hasScrollBody: false,
                  child: ErrorView(
                    error: error,
                    onRetry: () => ref.invalidate(coursesProvider),
                  ),
                ),
              ],
              _ => [
                const SliverFillRemaining(
                  hasScrollBody: false,
                  child: LoadingView(),
                ),
              ],
            },
            const SliverToBoxAdapter(child: SizedBox(height: AppSpacing.xxl)),
          ],
        ),
      ),
    );
  }
}

class _ResultsHeader extends StatelessWidget {
  const _ResultsHeader({
    required this.count,
    required this.query,
    required this.onClear,
  });

  final int? count;
  final CourseQuery query;
  final VoidCallback onClear;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: AppSpacing.sm),
      child: Row(
        children: [
          Expanded(
            child: Text(
              count == null
                  ? 'Loading courses…'
                  : '$count course${count == 1 ? '' : 's'} · ${query.sort.label}',
              style: context.text.bodySmall,
            ),
          ),
          if (query.hasFilters)
            TextButton.icon(
              onPressed: onClear,
              icon: const Icon(Icons.filter_alt_off_outlined, size: 18),
              label: const Text('Clear'),
            ),
        ],
      ),
    );
  }
}
