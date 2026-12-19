import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/theme/app_palette.dart';
import '../../../../core/utils/validators.dart';
import '../../../../core/widgets/app_button.dart';
import '../../../../core/widgets/app_text_field.dart';
import 'social_login_button.dart';

class SocialAccountInfo {
  const SocialAccountInfo({
    required this.name,
    required this.email,
    this.avatarColor,
  });

  final String name;
  final String email;
  final Color? avatarColor;
}

class SocialAccountPickerSheet extends ConsumerStatefulWidget {
  const SocialAccountPickerSheet({
    super.key,
    required this.provider,
    required this.onAccountSelected,
  });

  final SocialProvider provider;
  final Future<void> Function(String email, String fullName) onAccountSelected;

  static Future<void> show({
    required BuildContext context,
    required SocialProvider provider,
    required Future<void> Function(String email, String fullName)
    onAccountSelected,
  }) {
    return showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => SocialAccountPickerSheet(
        provider: provider,
        onAccountSelected: onAccountSelected,
      ),
    );
  }

  @override
  ConsumerState<SocialAccountPickerSheet> createState() =>
      _SocialAccountPickerSheetState();
}

class _SocialAccountPickerSheetState
    extends ConsumerState<SocialAccountPickerSheet> {
  bool _isAddingCustom = false;
  bool _isLoading = false;
  String? _selectedEmail;

  final _emailController = TextEditingController();
  final _nameController = TextEditingController();
  final _formKey = GlobalKey<FormState>();

  @override
  void dispose() {
    _emailController.dispose();
    _nameController.dispose();
    super.dispose();
  }

  List<SocialAccountInfo> _getDefaultAccounts() {
    if (widget.provider == SocialProvider.google) {
      return const [
        SocialAccountInfo(
          name: 'Personal Account',
          email: 'user.device@gmail.com',
          avatarColor: AppColors.googleBlue,
        ),
        SocialAccountInfo(
          name: 'Proshikhon Learner',
          email: 'learner.bd@gmail.com',
          avatarColor: AppColors.googleRed,
        ),
      ];
    } else {
      return const [
        SocialAccountInfo(
          name: 'Work / School Account',
          email: 'learner@proshikhon.onmicrosoft.com',
          avatarColor: AppColors.msBlue,
        ),
        SocialAccountInfo(
          name: 'Personal Microsoft',
          email: 'user.device@outlook.com',
          avatarColor: AppColors.msGreen,
        ),
      ];
    }
  }

  Future<void> _handleSelect(String email, String name) async {
    if (_isLoading) return;
    setState(() {
      _isLoading = true;
      _selectedEmail = email;
    });

    try {
      await widget.onAccountSelected(email, name);
      if (mounted) {
        Navigator.of(context).pop();
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _isLoading = false;
          _selectedEmail = null;
        });
      }
    }
  }

  Future<void> _handleCustomSubmit() async {
    if (!_formKey.currentState!.validate()) return;
    final email = _emailController.text.trim();
    final name = _nameController.text.trim().isNotEmpty
        ? _nameController.text.trim()
        : email.split('@').first;
    await _handleSelect(email, name);
  }

  @override
  Widget build(BuildContext context) {
    final isGoogle = widget.provider == SocialProvider.google;
    final providerTitle = isGoogle ? 'Google' : 'Microsoft';
    final headerAction = isGoogle ? 'Choose an account' : 'Pick an account';
    final accounts = _getDefaultAccounts();

    return Padding(
      padding: EdgeInsets.only(
        bottom: MediaQuery.of(context).viewInsets.bottom,
      ),
      child: Container(
        decoration: BoxDecoration(
          color: context.colors.surface,
          borderRadius: const BorderRadius.vertical(
            top: Radius.circular(AppRadius.xl),
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.15),
              blurRadius: 20,
              offset: const Offset(0, -4),
            ),
          ],
        ),
        child: SafeArea(
          top: false,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Center(
                child: Container(
                  margin: const EdgeInsets.only(top: AppSpacing.sm, bottom: 4),
                  width: 36,
                  height: 4,
                  decoration: BoxDecoration(
                    color: context.palette.border,
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),

              Padding(
                padding: const EdgeInsets.fromLTRB(
                  AppSpacing.lg,
                  AppSpacing.sm,
                  AppSpacing.lg,
                  AppSpacing.xs,
                ),
                child: Row(
                  children: [
                    SocialProviderIcon(provider: widget.provider, size: 24),
                    const SizedBox(width: AppSpacing.sm),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            headerAction,
                            style: context.text.titleMedium?.copyWith(
                              fontWeight: FontWeight.w700,
                              fontSize: 18,
                            ),
                          ),
                          Text(
                            'to continue to Proshikhon',
                            style: context.text.bodySmall?.copyWith(
                              color: context.palette.textSecondary,
                            ),
                          ),
                        ],
                      ),
                    ),
                    IconButton(
                      icon: const Icon(Icons.close_rounded, size: 20),
                      onPressed: _isLoading
                          ? null
                          : () => Navigator.pop(context),
                    ),
                  ],
                ),
              ),
              const Divider(height: 1),

              if (!_isAddingCustom) ...[
                ListView.separated(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  itemCount: accounts.length,
                  separatorBuilder: (_, _) =>
                      const Divider(height: 1, indent: 68),
                  itemBuilder: (context, index) {
                    final acc = accounts[index];
                    final isThisSelected =
                        _isLoading && _selectedEmail == acc.email;

                    return ListTile(
                      contentPadding: const EdgeInsets.symmetric(
                        horizontal: AppSpacing.lg,
                        vertical: 4,
                      ),
                      leading: CircleAvatar(
                        radius: 20,
                        backgroundColor:
                            acc.avatarColor ?? context.colors.primary,
                        child: Text(
                          acc.name.isNotEmpty ? acc.name[0].toUpperCase() : 'U',
                          style: const TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.bold,
                            fontSize: 16,
                          ),
                        ),
                      ),
                      title: Text(
                        acc.name,
                        style: context.text.titleSmall?.copyWith(
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      subtitle: Text(
                        acc.email,
                        style: context.text.bodySmall?.copyWith(
                          color: context.palette.textSecondary,
                        ),
                      ),
                      trailing: isThisSelected
                          ? const SizedBox(
                              width: 20,
                              height: 20,
                              child: CircularProgressIndicator(strokeWidth: 2),
                            )
                          : const Icon(
                              Icons.arrow_forward_ios_rounded,
                              size: 14,
                              color: Colors.grey,
                            ),
                      onTap: _isLoading
                          ? null
                          : () => _handleSelect(acc.email, acc.name),
                    );
                  },
                ),
                const Divider(height: 1, indent: 68),

                ListTile(
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: AppSpacing.lg,
                    vertical: 4,
                  ),
                  leading: CircleAvatar(
                    radius: 20,
                    backgroundColor: context.palette.surfaceAlt,
                    child: Icon(
                      Icons.person_add_alt_1_rounded,
                      size: 20,
                      color: context.palette.textPrimary,
                    ),
                  ),
                  title: Text(
                    isGoogle ? 'Add another account' : 'Use another account',
                    style: context.text.titleSmall?.copyWith(
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  subtitle: Text(
                    'Sign in with your personal $providerTitle ID',
                    style: context.text.bodySmall?.copyWith(
                      color: context.palette.textMuted,
                    ),
                  ),
                  trailing: const Icon(
                    Icons.arrow_forward_ios_rounded,
                    size: 14,
                    color: Colors.grey,
                  ),
                  onTap: _isLoading
                      ? null
                      : () {
                          setState(() {
                            _isAddingCustom = true;
                          });
                        },
                ),
              ] else ...[
                Padding(
                  padding: const EdgeInsets.all(AppSpacing.lg),
                  child: Form(
                    key: _formKey,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Row(
                          children: [
                            IconButton(
                              icon: const Icon(
                                Icons.arrow_back_rounded,
                                size: 20,
                              ),
                              padding: EdgeInsets.zero,
                              constraints: const BoxConstraints(),
                              onPressed: _isLoading
                                  ? null
                                  : () =>
                                        setState(() => _isAddingCustom = false),
                            ),
                            const SizedBox(width: AppSpacing.sm),
                            Text(
                              'Sign in with your $providerTitle Account',
                              style: context.text.titleSmall?.copyWith(
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: AppSpacing.md),
                        AppTextField(
                          label: '$providerTitle Email',
                          hint: isGoogle
                              ? 'example@gmail.com'
                              : 'example@outlook.com',
                          controller: _emailController,
                          keyboardType: TextInputType.emailAddress,
                          prefixIcon: Icons.email_outlined,
                          validator: (v) {
                            if (v == null || v.trim().isEmpty) {
                              return 'Please enter your email';
                            }
                            return Validators.email(v.trim());
                          },
                        ),
                        const SizedBox(height: AppSpacing.sm),
                        AppTextField(
                          label: 'Full Name (Optional)',
                          hint: 'Your Name',
                          controller: _nameController,
                          prefixIcon: Icons.badge_outlined,
                        ),
                        const SizedBox(height: AppSpacing.md),
                        AppButton(
                          label: 'Sign In with $providerTitle',
                          isLoading: _isLoading,
                          onPressed: _handleCustomSubmit,
                        ),
                      ],
                    ),
                  ),
                ),
              ],

              const Divider(height: 1),

              Padding(
                padding: const EdgeInsets.fromLTRB(
                  AppSpacing.lg,
                  AppSpacing.sm,
                  AppSpacing.lg,
                  AppSpacing.md,
                ),
                child: Text(
                  isGoogle
                      ? 'To continue, Google will share your name, email address, language preference, and profile picture with Proshikhon.'
                      : 'To continue, Microsoft will share your name and email address with Proshikhon.',
                  textAlign: TextAlign.center,
                  style: context.text.bodySmall?.copyWith(
                    fontSize: 11.5,
                    color: context.palette.textMuted,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
