import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/theme/app_palette.dart';
import '../../../../core/utils/responsive.dart';
import '../../../../domain/entities/course.dart';
import '../../../../domain/entities/course_query.dart';
import '../../../controllers/course_query_controller.dart';
import '../../../providers/course_providers.dart';

class CategoryFilterChips extends ConsumerWidget {
  const CategoryFilterChips({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final categories = ref.watch(categoriesProvider).value ?? const [];
    final selected = ref.watch(courseQueryProvider.select((q) => q.categoryId));
    final notifier = ref.read(courseQueryProvider.notifier);

    return _ChipRow(
      children: [
        _Chip(
          label: 'All',
          selected: selected == null,
          onTap: () => notifier.setCategory(null),
        ),
        for (final c in categories)
          _Chip(
            label: c.name,
            selected: selected == c.id,
            onTap: () => notifier.setCategory(selected == c.id ? null : c.id),
          ),
      ],
    );
  }
}

class DifficultyFilterChips extends ConsumerWidget {
  const DifficultyFilterChips({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final selected = ref.watch(courseQueryProvider.select((q) => q.difficulty));
    final notifier = ref.read(courseQueryProvider.notifier);
    return _ChipRow(
      children: [
        for (final d in Difficulty.values)
          _Chip(
            label: d.label,
            icon: Icons.signal_cellular_alt_rounded,
            selected: selected == d,
            outlined: true,
            onTap: () => notifier.setDifficulty(selected == d ? null : d),
          ),
      ],
    );
  }
}

class _ChipRow extends StatelessWidget {
  const _ChipRow({required this.children});
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 40,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: EdgeInsets.symmetric(
          horizontal: context.responsive.pagePadding,
        ),
        itemCount: children.length,
        separatorBuilder: (_, _) => const SizedBox(width: AppSpacing.xs),
        itemBuilder: (_, i) => children[i],
      ),
    );
  }
}

class _Chip extends StatelessWidget {
  const _Chip({
    required this.label,
    required this.selected,
    required this.onTap,
    this.icon,
    this.outlined = false,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;
  final IconData? icon;
  final bool outlined;

  @override
  Widget build(BuildContext context) {
    final primary = context.colors.primary;
    final palette = context.palette;
    final bg = selected
        ? (outlined ? palette.primarySoft : primary)
        : context.colors.surface;
    final fg = selected
        ? (outlined ? primary : Colors.white)
        : palette.textSecondary;
    return Semantics(
      selected: selected,
      button: true,
      child: Material(
        color: bg,
        shape: StadiumBorder(
          side: BorderSide(
            color: selected && outlined ? primary : palette.border,
          ),
        ),
        child: InkWell(
          customBorder: const StadiumBorder(),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (icon != null) ...[
                  Icon(icon, size: 14, color: fg),
                  const SizedBox(width: 4),
                ],
                Text(
                  label,
                  style: context.text.labelMedium?.copyWith(color: fg),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class SortButton extends StatelessWidget {
  const SortButton({super.key, required this.value, required this.onChanged});

  final CourseSort value;
  final ValueChanged<CourseSort> onChanged;

  Future<void> _open(BuildContext context) async {
    final picked = await showModalBottomSheet<CourseSort>(
      context: context,
      builder: (context) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(
                AppSpacing.page,
                0,
                AppSpacing.page,
                AppSpacing.sm,
              ),
              child: Text('Sort courses by', style: context.text.titleLarge),
            ),
            for (final s in CourseSort.values)
              ListTile(
                title: Text(s.label),
                trailing: s == value
                    ? Icon(Icons.check_rounded, color: context.colors.primary)
                    : null,
                onTap: () => Navigator.pop(context, s),
              ),
            const SizedBox(height: AppSpacing.sm),
          ],
        ),
      ),
    );
    if (picked != null) onChanged(picked);
  }

  @override
  Widget build(BuildContext context) {
    return Material(
      color: context.colors.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppRadius.md),
        side: BorderSide(color: context.palette.border),
      ),
      child: IconButton(
        tooltip: 'Sort: ${value.label}',
        onPressed: () => _open(context),
        icon: Icon(Icons.swap_vert_rounded, color: context.colors.primary),
        constraints: const BoxConstraints.tightFor(width: 52, height: 52),
      ),
    );
  }
}
