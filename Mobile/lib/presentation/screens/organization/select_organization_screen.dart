import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/errors/error_handler.dart';
import '../../../core/routes/app_routes.dart';
import '../../../core/theme/app_dimensions.dart';
import '../../../core/theme/app_palette.dart';
import '../../../core/utils/responsive.dart';
import '../../../core/utils/snackbar_utils.dart';
import '../../../core/widgets/app_button.dart';
import '../../../core/widgets/proshikhon_logo.dart';
import '../../../core/widgets/state_views.dart';
import '../../controllers/auth_controller.dart';
import '../../controllers/organization_controller.dart';
import 'widgets/organization_illustration.dart';
import 'widgets/organization_widgets.dart';

class SelectOrganizationScreen extends ConsumerWidget {
  const SelectOrganizationScreen({super.key});

  Future<void> _continue(BuildContext context, WidgetRef ref) async {
    try {
      await ref.read(organizationSelectionProvider.notifier).submit();
      if (context.mounted) context.go(AppRoutes.home);
    } catch (e) {
      if (context.mounted) {
        context.showSnack(messageFromError(e), type: SnackType.error);
      }
    }
  }

  Future<void> _enterCode(BuildContext context, WidgetRef ref) async {
    final org = await showDialog<String>(
      context: context,
      builder: (_) => const _JoinCodeDialog(),
    );
    if (org != null && context.mounted) {
      context.showSnack('$org selected', type: SnackType.success);
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final r = context.responsive;
    final small = r.isSmallPhone;
    final selection = ref.watch(organizationSelectionProvider);
    final controller = ref.read(organizationSelectionProvider.notifier);
    final visible = ref.watch(visibleOrganizationsProvider);
    final email = ref.watch(currentUserProvider.select((u) => u?.email));

    Widget padded(Widget child) => Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: AppSizes.maxFormWidth),
        child: Padding(
          padding: EdgeInsets.symmetric(horizontal: r.pagePadding),
          child: child,
        ),
      ),
    );

    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            Expanded(
              child: ListView(
                keyboardDismissBehavior:
                    ScrollViewKeyboardDismissBehavior.onDrag,
                padding: const EdgeInsets.only(bottom: AppSpacing.md),
                children: [
                  padded(
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        const SizedBox(height: AppSpacing.md),
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            ProshikhonLogo(markSize: small ? 36 : 42),
                            const Spacer(),
                            const SetupStepIndicator(step: 1, total: 3),
                          ],
                        ),
                        const SizedBox(height: AppSpacing.lg),
                        _Header(small: small),
                        const SizedBox(height: AppSpacing.lg),
                        TextField(
                          onChanged: controller.setQuery,
                          textInputAction: TextInputAction.search,
                          decoration: const InputDecoration(
                            hintText: 'Search your organization...',
                            prefixIcon: Icon(Icons.search_rounded),
                          ),
                        ),
                        const SizedBox(height: AppSpacing.lg),
                        Text(
                          selection.query.trim().isEmpty
                              ? 'Recent Organizations'
                              : 'Search Results',
                          style: context.text.bodyMedium?.copyWith(
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                        const SizedBox(height: AppSpacing.sm),
                        visible.when(
                          loading: () => const LoadingView(),
                          error: (e, _) => ErrorView(
                            error: e,
                            onRetry: () =>
                                ref.invalidate(organizationsProvider),
                          ),
                          data: (list) => list.isEmpty
                              ? Padding(
                                  padding: const EdgeInsets.symmetric(
                                    vertical: AppSpacing.lg,
                                  ),
                                  child: Text(
                                    'No organization matches '
                                    '"${selection.query.trim()}". Try the '
                                    'organization code below.',
                                    textAlign: TextAlign.center,
                                    style: context.text.bodyMedium,
                                  ),
                                )
                              : Column(
                                  children: [
                                    for (final org in list) ...[
                                      OrganizationTile(
                                        organization: org,
                                        selected:
                                            org.id == selection.selectedId,
                                        onTap: () => controller.select(org.id),
                                      ),
                                      const SizedBox(height: AppSpacing.xs),
                                    ],
                                  ],
                                ),
                        ),
                        const SizedBox(height: AppSpacing.md),
                        CantFindOrganizationCard(
                          onTap: () => _enterCode(context, ref),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            padded(
              Padding(
                padding: const EdgeInsets.only(top: AppSpacing.sm),
                child: Column(
                  children: [
                    AppButton.cta(
                      label: 'Continue',
                      height: 52,
                      isLoading: selection.submitting,
                      onPressed: selection.selectedId == null
                          ? null
                          : () => _continue(context, ref),
                    ),
                    TextButton(
                      onPressed: selection.submitting
                          ? null
                          : () => ref
                                .read(authControllerProvider.notifier)
                                .logout(),
                      child: Text(
                        email == null ? 'Sign out' : 'Not $email? Sign out',
                        style: context.text.bodySmall?.copyWith(
                          color: context.colors.primary,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _Header extends StatelessWidget {
  const _Header({required this.small});
  final bool small;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, c) {
        final art = (c.maxWidth * 0.36).clamp(110.0, 160.0);
        return Row(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Select Your\nOrganization',
                    style: context.text.headlineMedium?.copyWith(
                      fontSize: small ? 26 : 30,
                      fontWeight: FontWeight.w800,
                      height: 1.15,
                    ),
                  ),
                  const SizedBox(height: AppSpacing.sm),
                  Text(
                    'Choose your company or organization to continue.',
                    style: context.text.bodyLarge,
                  ),
                ],
              ),
            ),
            const SizedBox(width: AppSpacing.xs),
            OrganizationIllustration(size: art),
          ],
        );
      },
    );
  }
}

class _JoinCodeDialog extends ConsumerStatefulWidget {
  const _JoinCodeDialog();

  @override
  ConsumerState<_JoinCodeDialog> createState() => _JoinCodeDialogState();
}

class _JoinCodeDialogState extends ConsumerState<_JoinCodeDialog> {
  final _code = TextEditingController();
  String? _error;
  bool _checking = false;

  @override
  void dispose() {
    _code.dispose();
    super.dispose();
  }

  Future<void> _apply() async {
    setState(() {
      _checking = true;
      _error = null;
    });
    try {
      final org = await ref
          .read(organizationSelectionProvider.notifier)
          .selectByCode(_code.text);
      if (mounted) Navigator.pop(context, org.name);
    } catch (e) {
      if (mounted) setState(() => _error = messageFromError(e));
    } finally {
      if (mounted) setState(() => _checking = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('Enter organization code'),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Ask your admin for your organization’s join code.',
            style: context.text.bodyMedium,
          ),
          const SizedBox(height: AppSpacing.md),
          TextField(
            controller: _code,
            autofocus: true,
            textCapitalization: TextCapitalization.characters,
            onSubmitted: (_) => _apply(),
            decoration: InputDecoration(
              hintText: 'e.g. DESHIT',
              errorText: _error,
              prefixIcon: const Icon(Icons.vpn_key_outlined),
            ),
          ),
        ],
      ),
      actions: [
        TextButton(
          onPressed: _checking ? null : () => Navigator.pop(context),
          child: const Text('Cancel'),
        ),
        TextButton(
          onPressed: _checking ? null : _apply,
          child: _checking
              ? const SizedBox(
                  width: 18,
                  height: 18,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : const Text('Apply'),
        ),
      ],
    );
  }
}
