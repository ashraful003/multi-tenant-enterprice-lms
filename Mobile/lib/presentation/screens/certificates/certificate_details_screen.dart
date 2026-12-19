import 'package:barcode_widget/barcode_widget.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_constants.dart';
import '../../../core/errors/error_handler.dart';
import '../../../core/routes/app_routes.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_dimensions.dart';
import '../../../core/theme/app_palette.dart';
import '../../../core/utils/formatters.dart';
import '../../../core/utils/snackbar_utils.dart';
import '../../../core/widgets/common_widgets.dart';
import '../../../core/widgets/state_views.dart';
import '../../../domain/entities/certificate.dart';
import '../../controllers/certificate_actions.dart';
import '../../providers/learning_providers.dart';
import '../../services/certificate_pdf.dart';
import '../../widgets/certificate_widgets.dart';
import '../home/widgets/home_header.dart';

const _verificationHost = 'verification.proshikhon.com';

class CertificateDetailsScreen extends ConsumerWidget {
  const CertificateDetailsScreen({super.key, required this.certificateId});

  final String certificateId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final cert = ref.watch(certificateByIdProvider(certificateId));
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: AsyncValueView(
          value: cert,
          onRetry: () => ref.invalidate(certificateByIdProvider(certificateId)),
          data: (c) =>
              _Body(certificate: c, accent: certificateAccent(ref, c.courseId)),
        ),
      ),
    );
  }
}

class _Body extends ConsumerStatefulWidget {
  const _Body({required this.certificate, required this.accent});

  final Certificate certificate;
  final Color accent;

  @override
  ConsumerState<_Body> createState() => _BodyState();
}

class _BodyState extends ConsumerState<_Body> {
  bool _downloading = false;
  bool _sharing = false;

  Certificate get c => widget.certificate;

  Future<void> _download() async {
    setState(() => _downloading = true);
    try {
      final done = await ref
          .read(certificateActionsProvider)
          .download(c, accent: widget.accent);
      if (done && mounted) {
        context.showSnack('Certificate saved as PDF', type: SnackType.success);
      }
    } catch (e) {
      if (mounted) {
        context.showSnack(messageFromError(e), type: SnackType.error);
      }
    } finally {
      if (mounted) setState(() => _downloading = false);
    }
  }

  Future<void> _share() async {
    if (_sharing) return;
    setState(() => _sharing = true);
    try {
      await ref
          .read(certificateActionsProvider)
          .share(c, accent: widget.accent);
    } catch (e) {
      if (mounted) {
        context.showSnack(messageFromError(e), type: SnackType.error);
      }
    } finally {
      if (mounted) setState(() => _sharing = false);
    }
  }

  void _copy(String text, String message) {
    Clipboard.setData(ClipboardData(text: text));
    context.showSnack(message, type: SnackType.success);
  }

  void _verify() {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (_) => _VerificationSheet(certificate: c),
    );
  }

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    return ListView(
      padding: const EdgeInsets.only(bottom: AppSpacing.lg),
      children: [
        ResponsiveCenter(
          maxWidth: 820,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const SizedBox(height: AppSpacing.xs),
              const HomeHeader(),
              const SizedBox(height: AppSpacing.xs),
              Row(
                children: [
                  IconButton(
                    tooltip: 'Back',
                    padding: EdgeInsets.zero,
                    visualDensity: VisualDensity.compact,
                    onPressed: () => context.canPop()
                        ? context.pop()
                        : context.go(AppRoutes.certificates),
                    icon: const Icon(Icons.arrow_back_rounded, size: 26),
                  ),
                  const SizedBox(width: AppSpacing.xs),
                  Expanded(
                    child: Text(
                      'Certificate Details',
                      style: context.text.headlineSmall?.copyWith(
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                  IconButton(
                    tooltip: 'Share',
                    onPressed: _sharing ? null : _share,
                    icon: Icon(
                      Icons.share_outlined,
                      color: context.colors.primary,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: AppSpacing.xs),
              Container(
                padding: const EdgeInsets.all(6),
                decoration: BoxDecoration(
                  color: context.colors.surface,
                  borderRadius: BorderRadius.circular(AppRadius.md),
                  border: Border.all(color: palette.border),
                  boxShadow: [BoxShadow(color: palette.shadow, blurRadius: 12)],
                ),
                child: CertificateView(certificate: c),
              ),
              const SizedBox(height: AppSpacing.md),
              _VerifiedCard(certificate: c),
              const SizedBox(height: AppSpacing.sm),
              _DetailsCard(
                certificate: c,
                onCopyId: () => _copy(c.credentialId, 'Certificate ID copied'),
              ),
              const SizedBox(height: AppSpacing.sm),
              _PublicVerificationNote(
                onOpenLink: () => _copy(
                  'https://$_verificationHost/${c.credentialId}',
                  'Verification link copied',
                ),
              ),
              const SizedBox(height: AppSpacing.md),
              Row(
                children: [
                  Expanded(
                    child: _ActionButton(
                      label: 'Download PDF',
                      icon: Icons.download_rounded,
                      filled: true,
                      busy: _downloading,
                      onPressed: _sharing ? null : _download,
                    ),
                  ),
                  const SizedBox(width: AppSpacing.xs),
                  Expanded(
                    child: _ActionButton(
                      label: 'Share',
                      icon: Icons.share_outlined,
                      busy: _sharing,
                      onPressed: _downloading ? null : _share,
                    ),
                  ),
                  const SizedBox(width: AppSpacing.xs),
                  Expanded(
                    child: _ActionButton(
                      label: 'Verify Online',
                      icon: Icons.open_in_new_rounded,
                      onPressed: _verify,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: AppSpacing.md),
              const _AchievementBanner(),
            ],
          ),
        ),
      ],
    );
  }
}

class _VerifiedCard extends StatelessWidget {
  const _VerifiedCard({required this.certificate});

  final Certificate certificate;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    return Container(
      padding: const EdgeInsets.all(AppSpacing.sm),
      decoration: BoxDecoration(
        color: palette.successSoft.withValues(alpha: 0.7),
        borderRadius: BorderRadius.circular(AppRadius.md),
        border: Border.all(color: palette.success.withValues(alpha: 0.15)),
      ),
      child: Row(
        children: [
          Container(
            width: 36,
            height: 36,
            decoration: BoxDecoration(
              color: palette.success,
              shape: BoxShape.circle,
            ),
            child: const Icon(
              Icons.check_rounded,
              color: Colors.white,
              size: 24,
            ),
          ),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Verified Certificate',
                  style: context.text.titleMedium?.copyWith(
                    color: palette.success,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  'This certificate is authentic and has been verified by '
                  '${AppConstants.appName}.',
                  style: context.text.bodySmall?.copyWith(fontSize: 12),
                ),
              ],
            ),
          ),
          const SizedBox(width: AppSpacing.xs),
          Container(
            padding: const EdgeInsets.fromLTRB(10, 8, 10, 6),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(AppRadius.sm),
              border: Border.all(color: palette.border),
            ),
            child: Column(
              children: [
                BarcodeWidget(
                  barcode: Barcode.qrCode(),
                  data: CertificatePdf.verificationText(certificate),
                  width: 50,
                  height: 50,
                  drawText: false,
                  color: AppColors.navy,
                ),
                const SizedBox(height: 4),
                Text(
                  'Scan to Verify',
                  style: context.text.labelSmall?.copyWith(
                    fontSize: 10.5,
                    color: AppColors.textPrimary,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _DetailsCard extends StatelessWidget {
  const _DetailsCard({required this.certificate, required this.onCopyId});

  final Certificate certificate;
  final VoidCallback onCopyId;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final c = certificate;
    final primary = context.colors.primary;
    final rows = <(IconData, Color, String, Widget)>[
      (
        Icons.badge_outlined,
        primary,
        'Certificate ID',
        _Value(c.credentialId, mono: true),
      ),
      (
        Icons.calendar_month_outlined,
        palette.purple,
        'Issue Date',
        _Value(Formatters.date(c.issuedAt)),
      ),
      (
        Icons.menu_book_outlined,
        palette.orange,
        'Course Name',
        _Value(c.courseTitle),
      ),
      (
        Icons.account_balance_outlined,
        AppColors.secondary,
        'Organization',
        const _Value(AppConstants.appName),
      ),
      (
        Icons.verified_user_outlined,
        palette.success,
        'Verification Status',
        Align(
          alignment: Alignment.centerLeft,
          child: StatusPill(
            label: 'Verified',
            icon: Icons.check_circle_rounded,
            color: palette.success,
            background: palette.successSoft,
          ),
        ),
      ),
    ];
    const iconSize = 38.0;
    return Container(
      padding: const EdgeInsets.fromLTRB(
        AppSpacing.md,
        AppSpacing.xs,
        AppSpacing.sm,
        AppSpacing.xs,
      ),
      decoration: BoxDecoration(
        color: context.colors.surface,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: palette.border.withValues(alpha: 0.8)),
        boxShadow: [
          BoxShadow(
            color: palette.shadow,
            blurRadius: 14,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        children: [
          for (var i = 0; i < rows.length; i++) ...[
            if (i > 0)
              Divider(
                height: 1,
                indent: iconSize + AppSpacing.sm,
                color: palette.border,
              ),
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 11),
              child: Row(
                children: [
                  Container(
                    width: iconSize,
                    height: iconSize,
                    decoration: BoxDecoration(
                      color: rows[i].$2.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(AppRadius.sm),
                    ),
                    child: Icon(rows[i].$1, size: 20, color: rows[i].$2),
                  ),
                  const SizedBox(width: AppSpacing.sm),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          rows[i].$3,
                          style: context.text.labelSmall?.copyWith(
                            fontSize: 11.5,
                            color: palette.textSecondary,
                          ),
                        ),
                        const SizedBox(height: 3),
                        rows[i].$4,
                      ],
                    ),
                  ),
                  if (i == 0) ...[
                    const SizedBox(width: AppSpacing.xs),
                    Material(
                      color: primary.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(AppRadius.sm),
                      child: InkWell(
                        onTap: onCopyId,
                        borderRadius: BorderRadius.circular(AppRadius.sm),
                        child: Tooltip(
                          message: 'Copy certificate ID',
                          child: Padding(
                            padding: const EdgeInsets.all(8),
                            child: Icon(
                              Icons.copy_rounded,
                              size: 18,
                              color: primary,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _Value extends StatelessWidget {
  const _Value(this.text, {this.mono = false});
  final String text;

  final bool mono;

  @override
  Widget build(BuildContext context) {
    return Text(
      text,
      maxLines: 2,
      overflow: TextOverflow.ellipsis,
      style: context.text.bodyMedium?.copyWith(
        fontSize: 14,
        fontWeight: FontWeight.w700,
        letterSpacing: mono ? 0.6 : null,
        color: context.palette.textPrimary,
      ),
    );
  }
}

class _PublicVerificationNote extends StatelessWidget {
  const _PublicVerificationNote({required this.onOpenLink});

  final VoidCallback onOpenLink;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final primary = context.colors.primary;
    return Container(
      padding: const EdgeInsets.all(AppSpacing.sm),
      decoration: BoxDecoration(
        color: palette.primarySoft.withValues(alpha: 0.6),
        borderRadius: BorderRadius.circular(AppRadius.md),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 30,
            height: 30,
            decoration: BoxDecoration(color: primary, shape: BoxShape.circle),
            child: const Icon(
              Icons.info_outline_rounded,
              color: Colors.white,
              size: 20,
            ),
          ),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'This certificate can be publicly verified using the QR '
                  'code above or by entering the certificate ID on our '
                  'verification page.',
                  style: context.text.bodySmall?.copyWith(
                    fontSize: 12,
                    height: 1.4,
                  ),
                ),
                const SizedBox(height: 4),
                InkWell(
                  onTap: onOpenLink,
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Flexible(
                        child: Text(
                          'Visit $_verificationHost',
                          style: context.text.bodySmall?.copyWith(
                            fontSize: 12,
                            color: primary,
                            fontWeight: FontWeight.w600,
                            decoration: TextDecoration.underline,
                            decorationColor: primary,
                          ),
                        ),
                      ),
                      const SizedBox(width: 4),
                      Icon(Icons.open_in_new_rounded, size: 14, color: primary),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _ActionButton extends StatelessWidget {
  const _ActionButton({
    required this.label,
    required this.icon,
    required this.onPressed,
    this.filled = false,
    this.busy = false,
  });

  final String label;
  final IconData icon;
  final VoidCallback? onPressed;
  final bool filled;
  final bool busy;

  @override
  Widget build(BuildContext context) {
    final primary = context.colors.primary;
    final fg = filled ? Colors.white : primary;
    final shape = RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(AppRadius.sm),
    );
    final child = busy
        ? SizedBox.square(
            dimension: 18,
            child: CircularProgressIndicator(strokeWidth: 2, color: fg),
          )
        : FittedBox(
            fit: BoxFit.scaleDown,
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(icon, size: 18),
                const SizedBox(width: 6),
                Text(label, maxLines: 1),
              ],
            ),
          );
    final textStyle = context.text.labelLarge?.copyWith(
      fontSize: 13,
      fontWeight: FontWeight.w600,
    );
    const padding = EdgeInsets.symmetric(horizontal: 6);
    return SizedBox(
      height: 44,
      child: filled
          ? FilledButton(
              onPressed: busy ? null : onPressed,
              style: FilledButton.styleFrom(
                backgroundColor: primary,
                foregroundColor: Colors.white,
                disabledBackgroundColor: busy ? primary : null,
                shape: shape,
                padding: padding,
                textStyle: textStyle,
              ),
              child: child,
            )
          : OutlinedButton(
              onPressed: busy ? null : onPressed,
              style: OutlinedButton.styleFrom(
                foregroundColor: primary,
                side: BorderSide(color: primary.withValues(alpha: 0.5)),
                shape: shape,
                padding: padding,
                textStyle: textStyle,
              ),
              child: child,
            ),
    );
  }
}

class _AchievementBanner extends StatelessWidget {
  const _AchievementBanner();

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final primary = context.colors.primary;
    return Container(
      padding: const EdgeInsets.all(AppSpacing.sm),
      decoration: BoxDecoration(
        color: palette.primarySoft.withValues(alpha: 0.6),
        borderRadius: BorderRadius.circular(AppRadius.md),
      ),
      child: Row(
        children: [
          const Icon(
            Icons.emoji_events_rounded,
            color: AppColors.gold,
            size: 38,
          ),
          const SizedBox(width: AppSpacing.sm),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Great Achievement!',
                  style: context.text.titleSmall?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
                Text(
                  'Keep learning and building a brighter tomorrow.',
                  style: context.text.bodySmall?.copyWith(fontSize: 11.5),
                ),
              ],
            ),
          ),
          const SizedBox(width: AppSpacing.xs),
          OutlinedButton(
            onPressed: () => context.push(AppRoutes.courses),
            style: OutlinedButton.styleFrom(
              foregroundColor: primary,
              backgroundColor: context.colors.surface,
              side: BorderSide(color: primary.withValues(alpha: 0.4)),
              minimumSize: const Size(0, 36),
              visualDensity: VisualDensity.compact,
              padding: const EdgeInsets.symmetric(horizontal: 10),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(AppRadius.pill),
              ),
              textStyle: context.text.labelMedium?.copyWith(
                fontWeight: FontWeight.w600,
                fontSize: 11.5,
              ),
            ),
            child: const Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text('Explore More Courses'),
                SizedBox(width: 2),
                Icon(Icons.chevron_right_rounded, size: 18),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _VerificationSheet extends StatelessWidget {
  const _VerificationSheet({required this.certificate});

  final Certificate certificate;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final c = certificate;
    final rows = [
      ('Certificate ID', c.credentialId),
      ('Awarded to', c.recipientName),
      ('Course', c.courseTitle),
      ('Issued on', Formatters.date(c.issuedAt)),
      ('Issued by', AppConstants.appName),
    ];
    return SafeArea(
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
            Icon(Icons.verified_rounded, color: palette.success, size: 52),
            const SizedBox(height: AppSpacing.xs),
            Text(
              'Certificate is valid',
              textAlign: TextAlign.center,
              style: context.text.titleLarge?.copyWith(
                fontWeight: FontWeight.w800,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              'This ID matches an official ${AppConstants.appName} record.',
              textAlign: TextAlign.center,
              style: context.text.bodySmall,
            ),
            const SizedBox(height: AppSpacing.md),
            for (final (label, value) in rows)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 5),
                child: Row(
                  children: [
                    SizedBox(
                      width: 110,
                      child: Text(label, style: context.text.bodySmall),
                    ),
                    Expanded(
                      child: Text(
                        value,
                        style: context.text.bodyMedium?.copyWith(
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }
}
