import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_constants.dart';
import '../../../core/errors/error_handler.dart';
import '../../../core/routes/app_routes.dart';
import '../../../core/theme/app_dimensions.dart';
import '../../../core/theme/app_palette.dart';
import '../../../core/utils/responsive.dart';
import '../../../core/utils/snackbar_utils.dart';
import '../../../core/utils/validators.dart';
import '../../../core/widgets/app_button.dart';
import '../../../core/widgets/app_text_field.dart';
import '../../../core/widgets/proshikhon_logo.dart';
import '../../controllers/auth_controller.dart';
import '../../controllers/settings_controller.dart';
import 'widgets/login_illustration.dart';
import 'widgets/social_account_picker_sheet.dart';
import 'widgets/social_login_button.dart';

class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _identifier = TextEditingController();
  final _password = TextEditingController();
  bool _loading = false;

  @override
  void initState() {
    super.initState();
    ref.read(lastLoginIdentifierProvider.future).then((value) {
      if (mounted && value != null && _identifier.text.isEmpty) {
        _identifier.text = value;
      }
    });
  }

  @override
  void dispose() {
    _identifier.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    FocusScope.of(context).unfocus();
    if (!_formKey.currentState!.validate()) return;
    setState(() => _loading = true);
    try {
      await ref
          .read(authControllerProvider.notifier)
          .login(
            identifier: _identifier.text,
            password: _password.text,
            rememberMe: ref.read(settingsControllerProvider).rememberLogin,
          );
      if (mounted) context.go(AppRoutes.home);
    } catch (e) {
      if (mounted) {
        context.showSnack(messageFromError(e), type: SnackType.error);
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _useDemo() {
    _identifier.text = AppConstants.demoEmail;
    _password.text = AppConstants.demoPassword;
    _submit();
  }

  void _handleSocialLogin(SocialProvider provider) {
    SocialAccountPickerSheet.show(
      context: context,
      provider: provider,
      onAccountSelected: (email, fullName) async {
        try {
          await ref
              .read(authControllerProvider.notifier)
              .loginWithSocial(
                email: email,
                fullName: fullName,
                provider: provider == SocialProvider.google
                    ? 'Google'
                    : 'Microsoft',
              );
          if (mounted) {
            context.go(AppRoutes.home);
          }
        } catch (e) {
          if (mounted) {
            context.showSnack(messageFromError(e), type: SnackType.error);
          }
          rethrow;
        }
      },
    );
  }

  void _back() {
    if (context.canPop()) {
      context.pop();
    } else {
      context.go(AppRoutes.onboarding);
    }
  }

  void _contactAdmin() {
    showModalBottomSheet<void>(
      context: context,
      builder: (sheet) => SafeArea(
        child: Padding(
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
              Text('Get access to Proshikhon', style: sheet.text.titleLarge),
              const SizedBox(height: AppSpacing.xs),
              Text(
                'Your organization admin can add you to Proshikhon. You can '
                'also reach us at ${AppConstants.supportEmail}.\n\n'
                'In this offline version you can create a local account or '
                'explore with the demo account.',
                style: sheet.text.bodyMedium,
              ),
              const SizedBox(height: AppSpacing.lg),
              AppButton(
                label: 'Create an account',
                icon: Icons.person_add_alt_1_rounded,
                onPressed: () {
                  Navigator.pop(sheet);
                  context.push(AppRoutes.register);
                },
              ),
              const SizedBox(height: AppSpacing.sm),
              AppButton(
                label: 'Use demo account',
                variant: AppButtonVariant.outline,
                onPressed: () {
                  Navigator.pop(sheet);
                  _useDemo();
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final r = context.responsive;
    final small = r.isSmallPhone;
    const gap = SizedBox(height: AppSpacing.md);

    const bleed = AppSpacing.sm;
    final outer = (r.pagePadding + bleed * 0.5 - bleed).clamp(4.0, 40.0);
    Widget inset(Widget child) => Padding(
      padding: const EdgeInsets.symmetric(horizontal: bleed),
      child: child,
    );

    Widget padded(Widget child) => Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: AppSizes.maxFormWidth),
        child: Padding(
          padding: EdgeInsets.symmetric(horizontal: outer),
          child: child,
        ),
      ),
    );

    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: AutofillGroup(
          child: Form(
            key: _formKey,
            child: LayoutBuilder(
              builder: (context, viewport) => SingleChildScrollView(
                child: ConstrainedBox(
                  constraints: BoxConstraints(minHeight: viewport.maxHeight),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      padded(
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            inset(
                              Row(
                                children: [
                                  IconButton(
                                    tooltip: 'Back',
                                    onPressed: _back,
                                    icon: const Icon(
                                      Icons.arrow_back_ios_new_rounded,
                                      size: 20,
                                    ),
                                  ),
                                  const Spacer(),
                                  TextButton(
                                    onPressed: () => context.push(
                                      AppRoutes.info(InfoPage.help),
                                    ),
                                    child: const Text(
                                      'Need Help?',
                                      style: TextStyle(fontSize: 15),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            inset(_Header(small: small)),
                            _FormCard(
                              children: [
                                AppTextField(
                                  label: 'Work Email',
                                  dense: true,
                                  hint: 'you@company.com',
                                  controller: _identifier,
                                  prefixIcon: Icons.mail_outline_rounded,
                                  keyboardType: TextInputType.emailAddress,
                                  textInputAction: TextInputAction.next,
                                  autofillHints: const [AutofillHints.username],
                                  validator: Validators.email,
                                ),
                                gap,
                                AppTextField(
                                  label: 'Password',
                                  dense: true,
                                  hint: 'Enter your password',
                                  controller: _password,
                                  prefixIcon: Icons.lock_outline_rounded,
                                  isPassword: true,
                                  textInputAction: TextInputAction.done,
                                  autofillHints: const [AutofillHints.password],
                                  validator: Validators.loginPassword,
                                  onSubmitted: (_) => _submit(),
                                ),
                                Align(
                                  alignment: Alignment.centerRight,
                                  child: TextButton(
                                    onPressed: () =>
                                        context.push(AppRoutes.forgotPassword),
                                    child: const Text('Forgot Password?'),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: AppSpacing.xs),
                            inset(
                              Column(
                                crossAxisAlignment: CrossAxisAlignment.stretch,
                                children: [
                                  AppButton.cta(
                                    label: 'Sign In',
                                    height: 50,
                                    isLoading: _loading,
                                    onPressed: _submit,
                                  ),
                                  const SizedBox(height: AppSpacing.md),
                                  const _OrDivider(),
                                  const SizedBox(height: AppSpacing.md),
                                  SocialLoginButton(
                                    provider: SocialProvider.google,
                                    onPressed: () => _handleSocialLogin(
                                      SocialProvider.google,
                                    ),
                                  ),
                                  const SizedBox(height: AppSpacing.sm),
                                  SocialLoginButton(
                                    provider: SocialProvider.microsoft,
                                    onPressed: () => _handleSocialLogin(
                                      SocialProvider.microsoft,
                                    ),
                                  ),
                                  const SizedBox(height: AppSpacing.lg),
                                  const _SecureBanner(),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                      _WaveFooter(onContactAdmin: _contactAdmin),
                    ],
                  ),
                ),
              ),
            ),
          ),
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
        final art = (c.maxWidth * 0.38).clamp(130.0, 168.0);
        return Stack(
          clipBehavior: Clip.none,
          children: [
            Positioned(
              right: 0,
              bottom: 0,
              child: LoginIllustration(size: art),
            ),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Padding(
                  padding: const EdgeInsets.only(left: AppSpacing.xs),
                  child: ProshikhonLogo(markSize: small ? 36 : 44),
                ),
                SizedBox(height: small ? 32 : 46),
                Padding(
                  padding: EdgeInsets.only(right: art * 0.92),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      FittedBox(
                        fit: BoxFit.scaleDown,
                        alignment: Alignment.centerLeft,
                        child: Text(
                          'Welcome Back!',
                          style: context.text.headlineMedium?.copyWith(
                            fontSize: small ? 26 : 30,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                      const SizedBox(height: AppSpacing.xs),
                      Text(
                        'Sign in to continue your learning journey.',
                        style: context.text.bodyLarge,
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: AppSpacing.sm),
              ],
            ),
          ],
        );
      },
    );
  }
}

class _FormCard extends StatelessWidget {
  const _FormCard({required this.children});
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(
        AppSpacing.md,
        AppSpacing.md,
        AppSpacing.md,
        AppSpacing.xxs,
      ),
      decoration: BoxDecoration(
        color: context.palette.surfaceAlt.withValues(alpha: 0.7),
        borderRadius: BorderRadius.circular(AppRadius.xl),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: children,
      ),
    );
  }
}

class _OrDivider extends StatelessWidget {
  const _OrDivider();

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        const Expanded(child: Divider()),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: AppSpacing.md),
          child: Text(
            'OR',
            style: context.text.labelMedium?.copyWith(
              color: context.palette.textMuted,
            ),
          ),
        ),
        const Expanded(child: Divider()),
      ],
    );
  }
}

class _SecureBanner extends StatelessWidget {
  const _SecureBanner();

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.md,
        vertical: AppSpacing.sm,
      ),
      decoration: BoxDecoration(
        color: palette.surfaceAlt,
        borderRadius: BorderRadius.circular(AppRadius.md),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(
            Icons.verified_user_rounded,
            size: 20,
            color: palette.textSecondary,
          ),
          const SizedBox(width: AppSpacing.xs),
          Flexible(
            child: Text(
              'Secure login for a safer learning experience.',
              style: context.text.bodySmall,
            ),
          ),
        ],
      ),
    );
  }
}

class _WaveFooter extends StatelessWidget {
  const _WaveFooter({required this.onContactAdmin});

  final VoidCallback onContactAdmin;

  @override
  Widget build(BuildContext context) {
    return ClipPath(
      clipper: _WaveClipper(),
      child: ColoredBox(
        color: context.palette.primarySoft.withValues(alpha: 0.6),
        child: SafeArea(
          top: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(
              AppSpacing.page,
              AppSpacing.xxl + AppSpacing.sm,
              AppSpacing.page,
              AppSpacing.md,
            ),
            child: Column(
              children: [
                Text(
                  'New to Proshikhon?',
                  style: context.text.bodyMedium?.copyWith(
                    color: context.palette.textMuted,
                  ),
                ),
                TextButton(
                  onPressed: onContactAdmin,
                  style: TextButton.styleFrom(
                    visualDensity: VisualDensity.compact,
                  ),
                  child: const Text('Contact your Organization Admin'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _WaveClipper extends CustomClipper<Path> {
  @override
  Path getClip(Size s) => Path()
    ..moveTo(0, s.height * 0.35)
    ..quadraticBezierTo(
      s.width * 0.3,
      s.height * 0.05,
      s.width * 0.6,
      s.height * 0.25,
    )
    ..quadraticBezierTo(
      s.width * 0.85,
      s.height * 0.4,
      s.width,
      s.height * 0.15,
    )
    ..lineTo(s.width, s.height)
    ..lineTo(0, s.height)
    ..close();

  @override
  bool shouldReclip(covariant CustomClipper<Path> oldClipper) => false;
}
