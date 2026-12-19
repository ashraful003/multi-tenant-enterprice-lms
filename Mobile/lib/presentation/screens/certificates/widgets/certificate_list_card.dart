import 'package:barcode_widget/barcode_widget.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/errors/error_handler.dart';
import '../../../../core/routes/app_routes.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/theme/app_palette.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/utils/snackbar_utils.dart';
import '../../../../domain/entities/certificate.dart';
import '../../../controllers/certificate_actions.dart';
import '../../../providers/course_providers.dart';
import '../../../services/certificate_pdf.dart';
import '../../../widgets/certificate_widgets.dart';
import '../../../widgets/course_visuals.dart';

class CertificateListCard extends ConsumerStatefulWidget {
  const CertificateListCard({super.key, required this.certificate});

  final Certificate certificate;

  @override
  ConsumerState<CertificateListCard> createState() =>
      _CertificateListCardState();
}

class _CertificateListCardState extends ConsumerState<CertificateListCard> {
  bool _busy = false;

  Certificate get c => widget.certificate;

  void _view() => context.push(AppRoutes.certificate(c.id));

  Future<void> _run(
    Future<bool> Function(CertificateActions) action,
    String doneMessage,
  ) async {
    if (_busy) return;
    setState(() => _busy = true);
    try {
      final done = await action(ref.read(certificateActionsProvider));
      if (done && mounted) {
        context.showSnack(doneMessage, type: SnackType.success);
      }
    } catch (e) {
      if (mounted) {
        context.showSnack(messageFromError(e), type: SnackType.error);
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final accent = certificateAccent(ref, c.courseId);
    final image = ref.watch(
      courseByIdProvider(c.courseId).select((v) => v.value?.image),
    );
    final icon = image == null
        ? Icons.workspace_premium_rounded
        : CourseVisuals.artFor(image).icon;

    return Material(
      color: context.colors.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppRadius.lg),
        side: BorderSide(color: palette.border),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: _view,
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.sm),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              MiniCertificate(accent: accent, icon: icon, width: 72),
              const SizedBox(width: AppSpacing.sm),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(child: _Details(certificate: c)),
                        const SizedBox(width: 6),
                        _VerifyQr(certificate: c),
                      ],
                    ),
                    const SizedBox(height: AppSpacing.xs),
                    FittedBox(
                      fit: BoxFit.scaleDown,
                      alignment: Alignment.centerLeft,
                      child: Row(
                        children: [
                          _ActionButton(
                            icon: Icons.visibility_outlined,
                            label: 'View Certificate',
                            outlined: true,
                            onTap: _view,
                          ),
                          const SizedBox(width: 6),
                          _ActionButton(
                            icon: Icons.download_rounded,
                            label: 'Download PDF',
                            onTap: _busy
                                ? null
                                : () => _run(
                                    (a) => a.download(c, accent: accent),
                                    'Certificate saved as PDF',
                                  ),
                          ),
                          const SizedBox(width: 2),
                          _ActionButton(
                            icon: Icons.share_outlined,
                            label: 'Share',
                            onTap: _busy
                                ? null
                                : () => _run(
                                    (a) => a.share(c, accent: accent),
                                    'Certificate shared',
                                  ),
                          ),
                        ],
                      ),
                    ),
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

class _Details extends StatelessWidget {
  const _Details({required this.certificate});

  final Certificate certificate;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final c = certificate;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: Text(
                c.courseTitle,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: context.text.titleSmall?.copyWith(
                  fontSize: 14,
                  fontWeight: FontWeight.w700,
                  height: 1.2,
                ),
              ),
            ),
            const SizedBox(width: 4),
            const _VerifiedBadge(),
          ],
        ),
        if (c.courseSubtitle.isNotEmpty) ...[
          const SizedBox(height: 2),
          Text(
            c.courseSubtitle,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: context.text.bodySmall?.copyWith(fontSize: 11),
          ),
        ],
        const SizedBox(height: 6),
        Row(
          children: [
            Icon(
              Icons.calendar_today_outlined,
              size: 13,
              color: palette.textSecondary,
            ),
            const SizedBox(width: 4),
            Flexible(
              child: Text(
                'Issued: ${Formatters.date(c.issuedAt)}',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: context.text.bodySmall?.copyWith(fontSize: 11),
              ),
            ),
          ],
        ),
        const SizedBox(height: 2),
        Text(
          'Certificate ID: ${c.credentialId}',
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: context.text.bodySmall?.copyWith(fontSize: 10.5),
        ),
      ],
    );
  }
}

class _VerifiedBadge extends StatelessWidget {
  const _VerifiedBadge();

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    return Container(
      padding: const EdgeInsets.fromLTRB(4, 2, 7, 2),
      decoration: BoxDecoration(
        color: palette.successSoft,
        borderRadius: BorderRadius.circular(AppRadius.pill),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.check_circle_rounded, size: 14, color: palette.success),
          const SizedBox(width: 3),
          Text(
            'Verified',
            style: context.text.labelSmall?.copyWith(
              color: palette.success,
              fontWeight: FontWeight.w600,
              fontSize: 10.5,
            ),
          ),
        ],
      ),
    );
  }
}

class _VerifyQr extends StatelessWidget {
  const _VerifyQr({required this.certificate});

  final Certificate certificate;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Container(
          padding: const EdgeInsets.all(2),
          color: Colors.white,
          child: BarcodeWidget(
            barcode: Barcode.qrCode(),
            data: CertificatePdf.verificationText(certificate),
            width: 40,
            height: 40,
            drawText: false,
            color: AppColors.navy,
          ),
        ),
        const SizedBox(height: 2),
        Text(
          'Scan to Verify',
          style: context.text.labelSmall?.copyWith(fontSize: 8),
        ),
      ],
    );
  }
}

class _ActionButton extends StatelessWidget {
  const _ActionButton({
    required this.icon,
    required this.label,
    required this.onTap,
    this.outlined = false,
  });

  final IconData icon;
  final String label;
  final VoidCallback? onTap;

  final bool outlined;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final primary = context.colors.primary;
    final color = outlined ? primary : palette.textPrimary;
    return Material(
      color: outlined ? palette.primarySoft.withValues(alpha: 0.6) : null,
      type: outlined ? MaterialType.canvas : MaterialType.transparency,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppRadius.sm),
        side: outlined
            ? BorderSide(color: primary.withValues(alpha: 0.5))
            : BorderSide.none,
      ),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(AppRadius.sm),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 7),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 16, color: color),
              const SizedBox(width: 5),
              Text(
                label,
                style: context.text.labelMedium?.copyWith(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w500,
                  color: onTap == null ? palette.textMuted : color,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class MiniCertificate extends StatelessWidget {
  const MiniCertificate({
    super.key,
    required this.accent,
    required this.icon,
    this.width = 72,
  });

  final Color accent;
  final IconData icon;
  final double width;

  static const _w = 72.0;
  static const _h = 86.0;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: width,
      height: width * _h / _w,
      child: FittedBox(
        child: Container(
          width: _w,
          height: _h,
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(
            color: AppColors.paper,
            borderRadius: BorderRadius.circular(4),
            border: Border.all(color: AppColors.paperBorder),
            boxShadow: const [
              BoxShadow(color: Color(0x1A000000), blurRadius: 4),
            ],
          ),
          child: Stack(
            children: [
              Positioned(
                left: 0,
                top: 0,
                child: CustomPaint(
                  size: const Size(26, 26),
                  painter: _CornerPainter(accent, topLeft: true),
                ),
              ),
              Positioned(
                right: 0,
                bottom: 0,
                child: CustomPaint(
                  size: const Size(30, 30),
                  painter: _CornerPainter(accent, topLeft: false),
                ),
              ),
              Positioned.fill(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(6, 12, 6, 6),
                  child: Column(
                    children: [
                      Icon(icon, size: 16, color: accent),
                      const SizedBox(height: 3),
                      const Text(
                        'CERTIFICATE',
                        style: TextStyle(
                          fontSize: 6.4,
                          fontWeight: FontWeight.w800,
                          letterSpacing: 0.4,
                          color: AppColors.paperInk,
                        ),
                      ),
                      const Text(
                        'OF COMPLETION',
                        style: TextStyle(
                          fontSize: 4,
                          letterSpacing: 0.4,
                          color: AppColors.paperInk,
                        ),
                      ),
                      const SizedBox(height: 4),
                      for (final w in const [40.0, 30.0])
                        Container(
                          width: w,
                          height: 1.4,
                          margin: const EdgeInsets.only(bottom: 3),
                          color: AppColors.paperBorder,
                        ),
                    ],
                  ),
                ),
              ),
              const Positioned(
                right: 8,
                bottom: 8,
                child: CertificateSeal(size: 17),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _CornerPainter extends CustomPainter {
  const _CornerPainter(this.color, {required this.topLeft});

  final Color color;
  final bool topLeft;

  @override
  void paint(Canvas canvas, Size size) {
    final path = topLeft
        ? (Path()
            ..lineTo(size.width, 0)
            ..lineTo(0, size.height)
            ..close())
        : (Path()
            ..moveTo(size.width, 0)
            ..lineTo(size.width, size.height)
            ..lineTo(0, size.height)
            ..close());
    canvas.drawPath(
      path,
      Paint()
        ..shader = LinearGradient(
          colors: [color, color.withValues(alpha: 0.65)],
        ).createShader(Offset.zero & size),
    );
  }

  @override
  bool shouldRepaint(_CornerPainter old) => old.color != color;
}
