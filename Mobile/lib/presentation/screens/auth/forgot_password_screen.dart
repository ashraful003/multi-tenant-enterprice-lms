import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/errors/error_handler.dart';
import '../../../core/routes/app_routes.dart';
import '../../../core/theme/app_dimensions.dart';
import '../../../core/theme/app_palette.dart';
import '../../../core/utils/snackbar_utils.dart';
import '../../../core/utils/validators.dart';
import '../../../core/widgets/app_button.dart';
import '../../../core/widgets/app_text_field.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../controllers/auth_controller.dart';
import 'widgets/auth_scaffold.dart';
import 'widgets/password_checklist.dart';

enum _Step { email, reset, done }

class ForgotPasswordScreen extends ConsumerStatefulWidget {
  const ForgotPasswordScreen({super.key});

  @override
  ConsumerState<ForgotPasswordScreen> createState() =>
      _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends ConsumerState<ForgotPasswordScreen> {
  final _emailForm = GlobalKey<FormState>();
  final _resetForm = GlobalKey<FormState>();
  final _email = TextEditingController();
  final _code = TextEditingController();
  final _password = TextEditingController();
  final _confirm = TextEditingController();

  _Step _step = _Step.email;
  String? _demoCode;
  bool _loading = false;

  @override
  void dispose() {
    for (final c in [_email, _code, _password, _confirm]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _run(Future<void> Function() action) async {
    FocusScope.of(context).unfocus();
    setState(() => _loading = true);
    try {
      await action();
    } catch (e) {
      if (mounted) {
        context.showSnack(messageFromError(e), type: SnackType.error);
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _sendCode() {
    if (!_emailForm.currentState!.validate()) return;
    _run(() async {
      final code = await ref
          .read(authControllerProvider.notifier)
          .requestPasswordReset(_email.text);
      setState(() {
        _demoCode = code;
        _step = _Step.reset;
      });
    });
  }

  void _reset() {
    if (!_resetForm.currentState!.validate()) return;
    _run(() async {
      await ref
          .read(authControllerProvider.notifier)
          .resetPassword(
            email: _email.text,
            code: _code.text,
            newPassword: _password.text,
            confirmPassword: _confirm.text,
          );
      setState(() => _step = _Step.done);
    });
  }

  @override
  Widget build(BuildContext context) {
    final (title, subtitle) = switch (_step) {
      _Step.email => (
        'Forgot Password?',
        'Enter the email linked to your account and we’ll send you a '
            'verification code.',
      ),
      _Step.reset => (
        'Reset Password',
        'Enter the reset code and choose a new password.',
      ),
      _Step.done => (
        'Password Updated',
        'You can now sign in with your new password.',
      ),
    };

    return AuthScaffold(
      title: title,
      subtitle: subtitle,
      icon: Icons.key_rounded,
      showBack: true,
      child: AnimatedSwitcher(
        duration: AppDurations.medium,
        child: switch (_step) {
          _Step.email => _emailStep(),
          _Step.reset => _resetStep(),
          _Step.done => _doneStep(),
        },
      ),
    );
  }

  Widget _emailStep() {
    return Form(
      key: _emailForm,
      child: Column(
        key: const ValueKey('email'),
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          AppTextField(
            label: 'Email Address',
            hint: 'you@example.com',
            controller: _email,
            prefixIcon: Icons.mail_outline_rounded,
            keyboardType: TextInputType.emailAddress,
            validator: Validators.email,
            onSubmitted: (_) => _sendCode(),
          ),
          const SizedBox(height: AppSpacing.lg),
          AppButton.cta(
            label: 'Send Verification Code',
            isLoading: _loading,
            onPressed: _sendCode,
          ),
          const SizedBox(height: AppSpacing.md),
          const TipBanner(
            title: 'Offline demo',
            message:
                'The server creates a reset code for your account. While the '
                'system is in development it is shown on screen instead of '
                'being emailed.',
            icon: Icons.info_outline_rounded,
          ),
        ],
      ),
    );
  }

  Widget _resetStep() {
    final palette = context.palette;
    return Form(
      key: _resetForm,
      child: Column(
        key: const ValueKey('reset'),
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: const EdgeInsets.all(AppSpacing.sm),
            decoration: BoxDecoration(
              color: palette.successSoft,
              borderRadius: BorderRadius.circular(AppRadius.md),
            ),
            child: Row(
              children: [
                Icon(Icons.mark_email_read_outlined, color: palette.success),
                const SizedBox(width: AppSpacing.sm),
                Expanded(
                  child: Text.rich(
                    TextSpan(
                      text: (_demoCode ?? '').isEmpty
                          ? 'If ${_email.text.trim()} has an account, a reset '
                                'code was sent to it.'
                          : 'Reset code for ${_email.text.trim()}: ',
                      children: [
                        if ((_demoCode ?? '').isNotEmpty)
                          TextSpan(
                            text: _demoCode,
                            style: const TextStyle(
                              fontWeight: FontWeight.w800,
                              fontSize: 12,
                            ),
                          ),
                      ],
                    ),
                    style: context.text.bodyMedium,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: AppSpacing.md),
          AppTextField(
            label: 'Reset Code',
            hint: 'Paste the reset code',
            controller: _code,
            prefixIcon: Icons.pin_outlined,
            validator: (v) =>
                (v ?? '').trim().length >= 6 ? null : 'Enter the reset code',
          ),
          const SizedBox(height: AppSpacing.md),
          AppTextField(
            label: 'New Password',
            hint: 'Create a strong password',
            controller: _password,
            isPassword: true,
            prefixIcon: Icons.lock_outline_rounded,
            validator: Validators.password,
            onChanged: (_) => setState(() {}),
          ),
          const SizedBox(height: AppSpacing.sm),
          PasswordChecklist(password: _password.text),
          const SizedBox(height: AppSpacing.md),
          AppTextField(
            label: 'Confirm New Password',
            hint: 'Re-enter the new password',
            controller: _confirm,
            isPassword: true,
            prefixIcon: Icons.lock_outline_rounded,
            validator: (v) => Validators.confirmPassword(v, _password.text),
          ),
          const SizedBox(height: AppSpacing.lg),
          AppButton.cta(
            label: 'Reset Password',
            isLoading: _loading,
            onPressed: _reset,
          ),
          TextButton(
            onPressed: _loading ? null : _sendCode,
            child: const Text('Resend code'),
          ),
        ],
      ),
    );
  }

  Widget _doneStep() {
    final palette = context.palette;
    return Column(
      key: const ValueKey('done'),
      children: [
        Container(
          width: 88,
          height: 88,
          decoration: BoxDecoration(
            color: palette.successSoft,
            shape: BoxShape.circle,
          ),
          child: Icon(Icons.check_rounded, size: 48, color: palette.success),
        ),
        const SizedBox(height: AppSpacing.md),
        Text(
          'Your password has been reset successfully.',
          style: context.text.titleMedium,
          textAlign: TextAlign.center,
        ),
        const SizedBox(height: AppSpacing.lg),
        AppButton.cta(
          label: 'Back to Sign In',
          onPressed: () => context.go(AppRoutes.login),
        ),
      ],
    );
  }
}
