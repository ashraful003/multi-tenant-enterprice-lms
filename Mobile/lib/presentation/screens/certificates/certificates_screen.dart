import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/routes/app_routes.dart';
import '../../../core/theme/app_dimensions.dart';
import '../../../core/theme/app_palette.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/state_views.dart';
import '../../../domain/entities/certificate.dart';
import '../../providers/learning_providers.dart';
import '../../widgets/app_header.dart';
import '../home/widgets/home_header.dart';
import 'widgets/certificate_list_card.dart';

enum _Filter { all, recent, downloaded, shared }

extension on _Filter {
  String get label => switch (this) {
    _Filter.all => 'All',
    _Filter.recent => 'Recent',
    _Filter.downloaded => 'Downloaded',
    _Filter.shared => 'Shared',
  };
}

class CertificatesScreen extends ConsumerStatefulWidget {
  const CertificatesScreen({super.key});

  @override
  ConsumerState<CertificatesScreen> createState() => _CertificatesScreenState();
}

class _CertificatesScreenState extends ConsumerState<CertificatesScreen> {
  _Filter _filter = _Filter.all;
  String _query = '';

  static const _recentWindow = Duration(days: 30);

  List<Certificate> _visible(List<Certificate> all) {
    final now = DateTime.now();
    final q = _query.trim().toLowerCase();
    return all.where((c) {
      final matchesFilter = switch (_filter) {
        _Filter.all => true,
        _Filter.recent => now.difference(c.issuedAt) <= _recentWindow,
        _Filter.downloaded => c.isDownloaded,
        _Filter.shared => c.isShared,
      };
      if (!matchesFilter) return false;
      if (q.isEmpty) return true;
      return c.courseTitle.toLowerCase().contains(q) ||
          c.courseSubtitle.toLowerCase().contains(q) ||
          c.credentialId.toLowerCase().contains(q);
    }).toList();
  }

  @override
  Widget build(BuildContext context) {
    final certificates = ref.watch(certificatesProvider);
    final completed =
        ref.watch(learningSummaryProvider).value?.completed.length ?? 0;

    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: AsyncValueView(
          value: certificates,
          onRetry: () => ref.invalidate(certificatesProvider),
          data: (all) {
            final list = _visible(all);
            return RefreshIndicator(
              onRefresh: () async => ref.invalidate(certificatesProvider),
              child: CustomScrollView(
                slivers: [
                  SliverResponsivePadding(
                    top: AppSpacing.xs,
                    sliver: SliverToBoxAdapter(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          const HomeHeader(),
                          const SizedBox(height: AppSpacing.md),
                          const PageTitle(
                            showBack: true,
                            title: 'My Certificates',
                            subtitle:
                                'View, download, and share the certificates '
                                'you have earned.',
                          ),
                          _StatsCard(completed: completed, earned: all.length),
                          const SizedBox(height: AppSpacing.md),
                          _FilterPills(
                            selected: _filter,
                            onChanged: (f) => setState(() => _filter = f),
                          ),
                          const SizedBox(height: AppSpacing.sm),
                          TextField(
                            onChanged: (v) => setState(() => _query = v),
                            textInputAction: TextInputAction.search,
                            decoration: const InputDecoration(
                              hintText: 'Search certificates...',
                              prefixIcon: Icon(Icons.search_rounded),
                              isDense: true,
                            ),
                          ),
                          const SizedBox(height: AppSpacing.md),
                        ],
                      ),
                    ),
                  ),
                  if (list.isEmpty)
                    SliverFillRemaining(
                      hasScrollBody: false,
                      child: _EmptyState(
                        noneEarned: all.isEmpty,
                        filter: _filter,
                        searching: _query.trim().isNotEmpty,
                      ),
                    )
                  else
                    SliverResponsivePadding(
                      bottom: AppSpacing.xl,
                      sliver: SliverList.separated(
                        itemCount: list.length,
                        separatorBuilder: (_, _) =>
                            const SizedBox(height: AppSpacing.sm),
                        itemBuilder: (_, i) =>
                            CertificateListCard(certificate: list[i]),
                      ),
                    ),
                ],
              ),
            );
          },
        ),
      ),
    );
  }
}

class _StatsCard extends StatelessWidget {
  const _StatsCard({required this.completed, required this.earned});

  final int completed;
  final int earned;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final items = [
      (
        Icons.menu_book_rounded,
        context.colors.primary,
        completed,
        'Completed\nCourses',
      ),
      (
        Icons.workspace_premium_rounded,
        palette.success,
        earned,
        'Certificates\nEarned',
      ),
      (Icons.qr_code_2_rounded, palette.purple, earned, 'Verifiable\nQR'),
    ];
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.xs,
        vertical: AppSpacing.sm,
      ),
      decoration: BoxDecoration(
        color: palette.primarySoft.withValues(alpha: 0.6),
        borderRadius: BorderRadius.circular(AppRadius.lg),
      ),
      child: Row(
        children: [
          for (var i = 0; i < items.length; i++) ...[
            if (i > 0)
              SizedBox(
                height: 40,
                child: VerticalDivider(width: 1, color: palette.border),
              ),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 6),
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Row(
                    children: [
                      Container(
                        width: 38,
                        height: 38,
                        decoration: BoxDecoration(
                          color: items[i].$2.withValues(alpha: 0.14),
                          shape: BoxShape.circle,
                        ),
                        child: Icon(items[i].$1, color: items[i].$2, size: 22),
                      ),
                      const SizedBox(width: 8),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '${items[i].$3}',
                            style: context.text.titleMedium?.copyWith(
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          Text(
                            items[i].$4,
                            style: context.text.labelSmall?.copyWith(
                              fontSize: 10.5,
                              height: 1.15,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _FilterPills extends StatelessWidget {
  const _FilterPills({required this.selected, required this.onChanged});

  final _Filter selected;
  final ValueChanged<_Filter> onChanged;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final primary = context.colors.primary;
    return Row(
      children: [
        for (final f in _Filter.values) ...[
          if (f != _Filter.all) const SizedBox(width: 6),
          Expanded(
            flex: f == _Filter.downloaded ? 6 : 5,
            child: Material(
              color: f == selected ? primary : palette.surfaceAlt,
              borderRadius: BorderRadius.circular(AppRadius.sm),
              child: InkWell(
                borderRadius: BorderRadius.circular(AppRadius.sm),
                onTap: () => onChanged(f),
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 9),
                  child: Center(
                    child: FittedBox(
                      fit: BoxFit.scaleDown,
                      child: Text(
                        f.label,
                        style: context.text.labelMedium?.copyWith(
                          fontSize: 13,
                          fontWeight: f == selected
                              ? FontWeight.w600
                              : FontWeight.w500,
                          color: f == selected
                              ? Colors.white
                              : palette.textPrimary,
                        ),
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

class _EmptyState extends StatelessWidget {
  const _EmptyState({
    required this.noneEarned,
    required this.filter,
    required this.searching,
  });

  final bool noneEarned;
  final _Filter filter;
  final bool searching;

  @override
  Widget build(BuildContext context) {
    if (noneEarned) {
      return EmptyView(
        icon: Icons.workspace_premium_outlined,
        title: 'No certificates yet',
        message:
            'Complete all lessons and the knowledge check of a course to '
            'earn your first certificate.',
        actionLabel: 'Continue Learning',
        onAction: () => context.go(AppRoutes.learning),
      );
    }
    final (String title, String message) = searching
        ? ('No matches', 'Try a different course name or certificate ID.')
        : switch (filter) {
            _Filter.recent => (
              'Nothing recent',
              'Certificates earned in the last 30 days appear here.',
            ),
            _Filter.downloaded => (
              'No downloads yet',
              'Tap “Download PDF” on a certificate to save it.',
            ),
            _Filter.shared => (
              'Nothing shared yet',
              'Tap “Share” on a certificate to send it to others.',
            ),
            _Filter.all => ('No certificates', ''),
          };
    return EmptyView(
      icon: Icons.workspace_premium_outlined,
      title: title,
      message: message,
    );
  }
}
