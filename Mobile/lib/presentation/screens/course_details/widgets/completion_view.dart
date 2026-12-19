import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/routes/app_routes.dart';
import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/theme/app_palette.dart';
import '../../../../core/widgets/common_widgets.dart';
import '../../../../core/widgets/proshikhon_logo.dart';

typedef CompletionStat = ({
  IconData icon,
  Color color,
  String value,
  String label,
});

typedef CompletionNext = ({
  String title,
  String description,
  IconData icon,
  Color color,
  VoidCallback onTap,
});

class CompletionView extends StatelessWidget {
  const CompletionView({
    super.key,
    required this.eyebrow,
    required this.message,
    required this.stats,
    required this.primaryLabel,
    required this.primaryIcon,
    required this.onPrimary,
    required this.secondaryLabel,
    required this.onSecondary,
    required this.keepGoingMessage,
    required this.onShare,
    this.next,
  });

  final String eyebrow;
  final String message;
  final List<CompletionStat> stats;
  final String primaryLabel;
  final IconData primaryIcon;
  final VoidCallback onPrimary;
  final String secondaryLabel;
  final VoidCallback onSecondary;
  final String keepGoingMessage;
  final VoidCallback onShare;
  final CompletionNext? next;

  static const _medal = 'assets/images/module_completed_medal.png';

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final primary = context.colors.primary;
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: ListView(
          padding: const EdgeInsets.only(bottom: AppSpacing.xl),
          children: [
            ResponsiveCenter(
              maxWidth: 640,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      IconButton(
                        tooltip: 'Back',
                        padding: EdgeInsets.zero,
                        visualDensity: VisualDensity.compact,
                        onPressed: () => context.canPop()
                            ? context.pop()
                            : context.go(AppRoutes.learning),
                        icon: const Icon(
                          Icons.arrow_back_ios_new_rounded,
                          size: 20,
                        ),
                      ),
                      const SizedBox(width: AppSpacing.xs),
                      const ProshikhonLogo(markSize: 34),
                      const Spacer(),
                      IconButton(
                        tooltip: 'Share',
                        onPressed: onShare,
                        icon: const Icon(Icons.share_outlined),
                      ),
                    ],
                  ),
                  const SizedBox(height: AppSpacing.md),
                  Text(
                    eyebrow,
                    textAlign: TextAlign.center,
                    style: context.text.titleSmall?.copyWith(
                      color: primary,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 4),
                  FittedBox(
                    fit: BoxFit.scaleDown,
                    child: Text(
                      'Congratulations!',
                      style: context.text.displaySmall?.copyWith(
                        fontSize: 34,
                        fontWeight: FontWeight.w800,
                        color: palette.textPrimary,
                      ),
                    ),
                  ),
                  const SizedBox(height: AppSpacing.xs),
                  Text(
                    message,
                    textAlign: TextAlign.center,
                    style: context.text.bodyLarge?.copyWith(
                      color: palette.textSecondary,
                      height: 1.45,
                    ),
                  ),
                  const SizedBox(height: AppSpacing.md),
                  TweenAnimationBuilder<double>(
                    tween: Tween(begin: 0.5, end: 1),
                    duration: const Duration(milliseconds: 900),
                    curve: Curves.elasticOut,
                    builder: (_, s, child) =>
                        Transform.scale(scale: s, child: child),
                    child: Center(
                      child: SizedBox(
                        width: 240,
                        height: 169,
                        child: ShaderMask(
                          blendMode: BlendMode.dstIn,
                          shaderCallback: (rect) => const RadialGradient(
                            radius: 0.72,
                            colors: [
                              Colors.black,
                              Colors.black,
                              Colors.transparent,
                            ],
                            stops: [0, 0.8, 1],
                          ).createShader(rect),
                          child: Image.asset(
                            _medal,
                            fit: BoxFit.contain,
                            filterQuality: FilterQuality.high,
                          ),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: AppSpacing.md),
                  Row(
                    children: [
                      for (var i = 0; i < stats.length; i++) ...[
                        if (i > 0) const SizedBox(width: AppSpacing.xs),
                        Expanded(child: _StatCard(stat: stats[i])),
                      ],
                    ],
                  ),
                  const SizedBox(height: AppSpacing.md),
                  _WideButton(
                    label: primaryLabel,
                    icon: primaryIcon,
                    filled: true,
                    onTap: onPrimary,
                  ),
                  const SizedBox(height: AppSpacing.sm),
                  _WideButton(label: secondaryLabel, onTap: onSecondary),
                  if (next != null) ...[
                    const SizedBox(height: AppSpacing.md),
                    _UpNextCard(next: next!),
                  ],
                  const SizedBox(height: AppSpacing.sm),
                  _KeepGoingBanner(message: keepGoingMessage),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _StatCard extends StatelessWidget {
  const _StatCard({required this.stat});
  final CompletionStat stat;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    return Container(
      padding: const EdgeInsets.symmetric(
        vertical: AppSpacing.sm,
        horizontal: 6,
      ),
      decoration: BoxDecoration(
        color: context.colors.surface,
        borderRadius: BorderRadius.circular(AppRadius.md),
        border: Border.all(color: palette.border),
      ),
      child: Column(
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: stat.color.withValues(alpha: 0.14),
              shape: BoxShape.circle,
            ),
            child: Icon(stat.icon, color: stat.color, size: 21),
          ),
          const SizedBox(height: 6),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              stat.value,
              style: context.text.titleLarge?.copyWith(
                fontWeight: FontWeight.w800,
              ),
            ),
          ),
          const SizedBox(height: 2),
          Text(
            stat.label,
            textAlign: TextAlign.center,
            maxLines: 2,
            style: context.text.labelSmall?.copyWith(
              fontSize: 11,
              height: 1.25,
            ),
          ),
        ],
      ),
    );
  }
}

class _WideButton extends StatelessWidget {
  const _WideButton({
    required this.label,
    required this.onTap,
    this.icon,
    this.filled = false,
  });

  final String label;
  final IconData? icon;
  final bool filled;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final primary = context.colors.primary;
    final fg = filled ? Colors.white : primary;
    return Material(
      color: filled ? primary : context.colors.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppRadius.md),
        side: filled
            ? BorderSide.none
            : BorderSide(color: primary.withValues(alpha: 0.6)),
      ),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(AppRadius.md),
        child: SizedBox(
          height: 52,
          child: Stack(
            alignment: Alignment.center,
            children: [
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (icon != null) ...[
                    Icon(icon, color: fg, size: 22),
                    const SizedBox(width: AppSpacing.xs),
                  ],
                  Text(
                    label,
                    style: context.text.titleSmall?.copyWith(
                      color: fg,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ),
              Positioned(
                right: AppSpacing.md,
                child: Icon(Icons.arrow_forward_rounded, color: fg),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _UpNextCard extends StatelessWidget {
  const _UpNextCard({required this.next});
  final CompletionNext next;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    return Material(
      color: context.colors.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppRadius.lg),
        side: BorderSide(color: palette.border),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: next.onTap,
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.sm),
          child: Row(
            children: [
              Container(
                width: 64,
                height: 64,
                decoration: BoxDecoration(
                  color: next.color.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(AppRadius.md),
                ),
                child: Icon(next.icon, color: next.color, size: 34),
              ),
              const SizedBox(width: AppSpacing.sm),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Up Next',
                      style: context.text.bodySmall?.copyWith(fontSize: 12),
                    ),
                    Text(
                      next.title,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: context.text.titleSmall?.copyWith(
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      next.description,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: context.text.bodySmall?.copyWith(fontSize: 12),
                    ),
                  ],
                ),
              ),
              Icon(Icons.chevron_right_rounded, color: palette.textSecondary),
            ],
          ),
        ),
      ),
    );
  }
}

class _KeepGoingBanner extends StatelessWidget {
  const _KeepGoingBanner({required this.message});
  final String message;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final primary = context.colors.primary;
    return Container(
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        color: palette.primarySoft.withValues(alpha: 0.7),
        borderRadius: BorderRadius.circular(AppRadius.lg),
      ),
      child: Stack(
        children: [
          Positioned(
            right: 0,
            bottom: 0,
            width: 96,
            height: 72,
            child: CustomPaint(painter: _SummitPainter(primary)),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(
              AppSpacing.md,
              AppSpacing.md,
              92,
              AppSpacing.md,
            ),
            child: Row(
              children: [
                Container(
                  width: 50,
                  height: 50,
                  decoration: BoxDecoration(
                    color: context.colors.surface,
                    shape: BoxShape.circle,
                  ),
                  child: Icon(
                    Icons.bar_chart_rounded,
                    color: primary,
                    size: 30,
                  ),
                ),
                const SizedBox(width: AppSpacing.sm),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Keep Going!',
                        style: context.text.titleSmall?.copyWith(
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        message,
                        style: context.text.bodySmall?.copyWith(
                          fontSize: 12,
                          height: 1.35,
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
    );
  }
}

class _SummitPainter extends CustomPainter {
  const _SummitPainter(this.color);
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    canvas
      ..drawPath(
        Path()
          ..moveTo(0, h)
          ..lineTo(w * 0.3, h * 0.55)
          ..lineTo(w * 0.5, h * 0.75)
          ..lineTo(w, h * 0.45)
          ..lineTo(w, h)
          ..close(),
        Paint()..color = color.withValues(alpha: 0.12),
      )
      ..drawPath(
        Path()
          ..moveTo(w * 0.25, h)
          ..lineTo(w * 0.68, h * 0.28)
          ..lineTo(w, h * 0.72)
          ..lineTo(w, h)
          ..close(),
        Paint()..color = color.withValues(alpha: 0.2),
      );
    final base = Offset(w * 0.68, h * 0.28);
    final top = base.translate(0, -h * 0.3);
    canvas
      ..drawLine(
        base,
        top,
        Paint()
          ..color = color
          ..strokeWidth = 1.8,
      )
      ..drawPath(
        Path()
          ..moveTo(top.dx, top.dy)
          ..lineTo(top.dx + w * 0.18, top.dy + h * 0.07)
          ..lineTo(top.dx, top.dy + h * 0.14)
          ..close(),
        Paint()..color = color,
      );
  }

  @override
  bool shouldRepaint(_SummitPainter old) => old.color != color;
}
