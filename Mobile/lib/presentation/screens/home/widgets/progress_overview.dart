import 'package:flutter/material.dart';

import '../../../../core/theme/app_dimensions.dart';
import '../../../../core/theme/app_palette.dart';
import '../../../../core/widgets/app_card.dart';
import '../../../../core/widgets/progress_widgets.dart';
import '../../../../domain/entities/learning_summary.dart';

class ProgressOverview extends StatelessWidget {
  const ProgressOverview({super.key, required this.summary});

  final LearningSummary summary;

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final inProgress = summary.inProgress.length + summary.notStarted.length;

    return LayoutBuilder(
      builder: (context, c) {
        final quoteWidth = (c.maxWidth * 0.24).clamp(80.0, 150.0);
        final cardWidth = c.maxWidth - quoteWidth - AppSpacing.sm;
        final ring = (cardWidth * 0.31).clamp(76.0, 120.0);

        return IntrinsicHeight(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Expanded(
                child: AppCard(
                  padding: const EdgeInsets.fromLTRB(
                    AppSpacing.sm,
                    AppSpacing.md,
                    AppSpacing.xs,
                    AppSpacing.md,
                  ),
                  child: Row(
                    children: [
                      Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          ProgressRing(
                            value: summary.overallFraction,
                            size: ring,
                            strokeWidth: ring * 0.12,
                            color: palette.success,
                            trackColor: palette.success.withValues(alpha: 0.16),
                            child: Text(
                              '${(summary.overallFraction * 100).round()}%',
                              style: context.text.headlineSmall?.copyWith(
                                fontWeight: FontWeight.w700,
                                fontSize: ring * 0.24,
                              ),
                            ),
                          ),
                          const SizedBox(height: AppSpacing.xs),
                          Text(
                            'Overall Progress',
                            style: context.text.bodySmall?.copyWith(
                              fontSize: 11.5,
                              color: palette.textPrimary,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ],
                      ),
                      Padding(
                        padding: const EdgeInsets.symmetric(
                          horizontal: AppSpacing.xs,
                          vertical: AppSpacing.xs,
                        ),
                        child: VerticalDivider(width: 1, color: palette.border),
                      ),
                      Expanded(
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                          children: [
                            _Stat(
                              icon: Icons.menu_book_rounded,
                              color: palette.success,
                              value: inProgress,
                              label: 'Courses in Progress',
                            ),
                            _Stat(
                              icon: Icons.check_circle_rounded,
                              color: palette.purple,
                              value: summary.completed.length,
                              label: 'Completed',
                            ),
                            _Stat(
                              icon: Icons.watch_later_rounded,
                              color: palette.orange,
                              value: summary.pendingAssessments,
                              label: 'Pending Assessments',
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: AppSpacing.sm),
              SizedBox(width: quoteWidth, child: const _QuoteCard()),
            ],
          ),
        );
      },
    );
  }
}

class _Stat extends StatelessWidget {
  const _Stat({
    required this.icon,
    required this.color,
    required this.value,
    required this.label,
  });

  final IconData icon;
  final Color color;
  final int value;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          Container(
            width: 32,
            height: 32,
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.16),
              borderRadius: BorderRadius.circular(AppRadius.sm),
            ),
            child: Icon(icon, size: 19, color: color),
          ),
          const SizedBox(width: 6),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '$value',
                  style: context.text.titleMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                    height: 1.1,
                  ),
                ),
                FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerLeft,
                  child: Text(
                    label,
                    maxLines: 1,
                    style: context.text.labelSmall?.copyWith(
                      fontSize: 10.5,
                      fontWeight: FontWeight.w400,
                    ),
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

class _QuoteCard extends StatelessWidget {
  const _QuoteCard();

  @override
  Widget build(BuildContext context) {
    final palette = context.palette;
    final primary = context.colors.primary;
    return Container(
      padding: const EdgeInsets.fromLTRB(
        AppSpacing.sm,
        AppSpacing.md,
        AppSpacing.xxs,
        AppSpacing.md,
      ),
      decoration: BoxDecoration(
        color: palette.primarySoft.withValues(alpha: 0.75),
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: primary.withValues(alpha: 0.08)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Text(
            '“',
            style: TextStyle(
              color: primary.withValues(alpha: 0.7),
              fontSize: 34,
              fontWeight: FontWeight.w700,
              height: 0.9,
            ),
          ),
          Text(
            '“Learning today for a better tomorrow.⁠”',
            style: context.text.bodySmall?.copyWith(
              color: palette.textPrimary,
              fontSize: 11,
              height: 1.35,
            ),
          ),
          const SizedBox(height: AppSpacing.xs),
          CustomPaint(
            size: const Size(34, 6),
            painter: _SquigglePainter(primary.withValues(alpha: 0.7)),
          ),
        ],
      ),
    );
  }
}

class _SquigglePainter extends CustomPainter {
  const _SquigglePainter(this.color);

  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final path = Path()
      ..moveTo(0, size.height * 0.8)
      ..quadraticBezierTo(
        size.width * 0.5,
        -size.height * 0.2,
        size.width,
        size.height * 0.45,
      );
    canvas.drawPath(
      path,
      Paint()
        ..color = color
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.6
        ..strokeCap = StrokeCap.round,
    );
  }

  @override
  bool shouldRepaint(_SquigglePainter old) => old.color != color;
}
