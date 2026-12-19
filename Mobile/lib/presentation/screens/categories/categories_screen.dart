import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/routes/app_routes.dart';
import '../../../core/theme/app_dimensions.dart';
import '../../../core/theme/app_palette.dart';
import '../../../core/utils/responsive.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/state_views.dart';
import '../../../domain/entities/category.dart';
import '../../providers/course_providers.dart';
import '../../widgets/app_header.dart';
import '../../widgets/course_visuals.dart';

class CategoriesScreen extends ConsumerWidget {
  const CategoriesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final categories = ref.watch(categoriesProvider);
    final counts = ref.watch(categoryCourseCountProvider).value ?? const {};
    final columns = context.responsive.value(
      phone: 2,
      tablet: 3,
      largeTablet: 4,
    );

    return Scaffold(
      appBar: const _CategoriesAppBar(),
      body: Stack(
        children: [
          Positioned(
            right: -120,
            top: -60,
            child: IgnorePointer(
              child: Container(
                width: 300,
                height: 300,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: context.palette.primarySoft.withValues(alpha: 0.45),
                ),
              ),
            ),
          ),
          AsyncValueView(
            value: categories,
            onRetry: () => ref.invalidate(categoriesProvider),
            data: (list) {
              if (list.isEmpty) {
                return const EmptyView(
                  title: 'No categories yet',
                  message:
                      'Categories will appear here once courses are added.',
                  icon: Icons.category_outlined,
                );
              }
              return CustomScrollView(
                slivers: [
                  SliverResponsivePadding(
                    top: AppSpacing.lg,
                    sliver: SliverToBoxAdapter(
                      child: Padding(
                        padding: const EdgeInsets.only(bottom: AppSpacing.md),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Browse by Category',
                              style: context.text.headlineMedium?.copyWith(
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              'Pick a field and start learning today.',
                              style: context.text.bodyLarge?.copyWith(
                                color: context.palette.textSecondary,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                  SliverResponsivePadding(
                    bottom: AppSpacing.xl,
                    sliver: SliverGrid.builder(
                      gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                        crossAxisCount: columns,
                        mainAxisSpacing: AppSpacing.sm,
                        crossAxisSpacing: AppSpacing.sm,
                        mainAxisExtent: 160,
                      ),
                      itemCount: list.length,
                      itemBuilder: (_, i) => _CategoryCard(
                        category: list[i],
                        count: counts[list[i].id] ?? 0,
                      ),
                    ),
                  ),
                ],
              );
            },
          ),
        ],
      ),
    );
  }
}

class _CategoriesAppBar extends StatelessWidget implements PreferredSizeWidget {
  const _CategoriesAppBar();

  @override
  Size get preferredSize => const Size.fromHeight(kToolbarHeight + 4);

  @override
  Widget build(BuildContext context) {
    return AppBar(
      backgroundColor: context.colors.surface,
      surfaceTintColor: Colors.transparent,
      titleSpacing: 0,
      leading: IconButton(
        tooltip: 'Back',
        onPressed: () => context.goBack(),
        icon: Icon(
          Icons.arrow_back_ios_new_rounded,
          color: context.colors.primary,
          size: 24,
        ),
      ),
      title: Padding(
        padding: const EdgeInsets.only(left: AppSpacing.lg),
        child: Text(
          'Categories',
          style: context.text.headlineSmall?.copyWith(
            fontWeight: FontWeight.w800,
          ),
        ),
      ),
    );
  }
}

class _CategoryCard extends StatelessWidget {
  const _CategoryCard({required this.category, required this.count});

  final Category category;
  final int count;

  static const Map<String, (IconData, Color)> _design = {
    'it': (Icons.laptop_rounded, Color(0xFF2563EB)),
    'mobile': (Icons.tablet_android_outlined, Color(0xFF7C3AED)),
    'web': (Icons.language_rounded, Color(0xFF0891B2)),
    'code': (Icons.code_rounded, Color(0xFF16A34A)),
    'database': (Icons.storage_rounded, Color(0xFFF59E0B)),
    'design': (Icons.palette_outlined, Color(0xFFDB2777)),
    'marketing': (Icons.campaign_outlined, Color(0xFF9333EA)),
    'security': (Icons.shield_outlined, Color(0xFFE11D48)),
    'cloud': (Icons.cloud_outlined, Color(0xFF2563EB)),
    'career': (Icons.trending_up_rounded, Color(0xFF0D9488)),
  };

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final (icon, color) =
        _design[category.iconKey] ??
        (
          CourseVisuals.categoryIcon(category.iconKey),
          Color(category.colorValue),
        );

    final radius = BorderRadius.circular(AppRadius.lg);
    return DecoratedBox(
      decoration: BoxDecoration(
        color: context.colors.surface,
        borderRadius: radius,
        border: Border.all(color: palette.border),
        boxShadow: [
          BoxShadow(
            color: palette.shadow,
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Material(
        type: MaterialType.transparency,
        child: InkWell(
          onTap: () => context.push(AppRoutes.category(category.id)),
          borderRadius: radius,
          child: Padding(
            padding: const EdgeInsets.all(AppSpacing.md),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  width: 46,
                  height: 46,
                  decoration: BoxDecoration(
                    color: color.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(AppRadius.md),
                  ),
                  child: Icon(icon, color: color, size: 26),
                ),
                const SizedBox(height: AppSpacing.sm),
                Text(
                  category.name,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: context.text.titleMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                    height: 1.25,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  '$count course${count == 1 ? '' : 's'}',
                  style: context.text.bodyMedium?.copyWith(
                    color: context.colors.primary,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
