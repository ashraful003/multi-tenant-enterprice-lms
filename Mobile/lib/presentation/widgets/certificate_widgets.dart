import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/constants/app_constants.dart';
import '../../core/theme/app_colors.dart';
import '../../core/utils/formatters.dart';
import '../../core/widgets/proshikhon_logo.dart';
import '../../domain/entities/certificate.dart';
import '../providers/course_providers.dart';
import 'course_visuals.dart';

Color certificateAccent(WidgetRef ref, String courseId) {
  final image = ref.watch(
    courseByIdProvider(courseId).select((c) => c.value?.image),
  );
  return image == null
      ? AppColors.primary
      : CourseVisuals.artFor(image).colors.first;
}

class CertificateView extends ConsumerWidget {
  const CertificateView({super.key, required this.certificate});

  final Certificate certificate;

  static const double _w = 640;
  static const double _h = 420;

  static String _signature(String name) {
    final parts = name.trim().split(RegExp(r'\s+'));
    if (parts.length < 2) return name;
    return '${parts.first[0]}. ${parts.last}';
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final accent = certificateAccent(ref, certificate.courseId);
    const ink = AppColors.paperInk;

    return AspectRatio(
      aspectRatio: _w / _h,
      child: FittedBox(
        child: SizedBox(
          width: _w,
          height: _h,
          child: Container(
            clipBehavior: Clip.antiAlias,
            decoration: BoxDecoration(
              color: AppColors.paper,
              borderRadius: BorderRadius.circular(8),
            ),
            child: Stack(
              children: [
                Positioned(
                  top: 0,
                  right: 0,
                  child: _Corner(color: accent, flip: false),
                ),
                Positioned(
                  bottom: 0,
                  left: 0,
                  child: _Corner(color: accent, flip: true),
                ),
                Positioned.fill(
                  child: Container(
                    margin: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      border: Border.all(
                        color: accent.withValues(alpha: 0.25),
                        width: 1.5,
                      ),
                      borderRadius: BorderRadius.circular(4),
                    ),
                  ),
                ),
                const Positioned(
                  left: 70,
                  top: 30,
                  child: ProshikhonLogo(
                    markSize: 30,
                    nameColor: AppColors.navy,
                  ),
                ),
                const Positioned(
                  right: 44,
                  top: 72,
                  child: Column(
                    children: [
                      CertificateSeal(size: 82),
                      SizedBox(height: 10),
                      Text(
                        'A BRIGHTER\nTOMORROW\nTOGETHER',
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          fontSize: 9.5,
                          height: 1.35,
                          letterSpacing: 1,
                          color: ink,
                        ),
                      ),
                    ],
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(70, 78, 70, 28),
                  child: Column(
                    children: [
                      const Text(
                        'CERTIFICATE',
                        style: TextStyle(
                          fontFamily: 'serif',
                          fontSize: 34,
                          letterSpacing: 5,
                          fontWeight: FontWeight.w700,
                          color: ink,
                          height: 1,
                        ),
                      ),
                      const SizedBox(height: 4),
                      const Text(
                        'OF COMPLETION',
                        style: TextStyle(
                          fontSize: 12,
                          letterSpacing: 4,
                          color: ink,
                        ),
                      ),
                      const SizedBox(height: 14),
                      const Text(
                        'THIS IS TO CERTIFY THAT',
                        style: TextStyle(
                          fontSize: 9.5,
                          letterSpacing: 2,
                          color: ink,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        certificate.recipientName,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontFamily: 'serif',
                          fontStyle: FontStyle.italic,
                          fontWeight: FontWeight.w600,
                          fontSize: 32,
                          color: ink,
                        ),
                      ),
                      Container(
                        width: 300,
                        height: 1,
                        color: AppColors.paperBorder,
                      ),
                      const SizedBox(height: 6),
                      const Text(
                        'has successfully completed the',
                        style: TextStyle(fontSize: 11.5, color: ink),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        certificate.courseTitle,
                        textAlign: TextAlign.center,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 24,
                          fontWeight: FontWeight.w700,
                          color: accent,
                        ),
                      ),
                      Text(
                        certificate.courseSubtitle,
                        style: const TextStyle(fontSize: 11, color: ink),
                      ),
                      const Spacer(),
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          Expanded(
                            child: _FooterItem(
                              label: 'Issued on',
                              value: Formatters.date(certificate.issuedAt),
                            ),
                          ),
                          Expanded(
                            child: Column(
                              children: [
                                Text(
                                  _signature(certificate.instructor),
                                  style: const TextStyle(
                                    fontFamily: 'cursive',
                                    fontStyle: FontStyle.italic,
                                    fontSize: 20,
                                    color: ink,
                                  ),
                                ),
                                Container(
                                  width: 130,
                                  height: 1,
                                  color: ink.withValues(alpha: 0.5),
                                ),
                                const SizedBox(height: 3),
                                Text(
                                  certificate.instructor,
                                  style: const TextStyle(
                                    fontSize: 10.5,
                                    fontWeight: FontWeight.w700,
                                    color: ink,
                                  ),
                                ),
                                const Text(
                                  'Course Instructor',
                                  style: TextStyle(fontSize: 9, color: ink),
                                ),
                                const Text(
                                  AppConstants.appName,
                                  style: TextStyle(fontSize: 9, color: ink),
                                ),
                              ],
                            ),
                          ),
                          Expanded(
                            child: _FooterItem(
                              label: 'Certificate ID',
                              value: certificate.credentialId,
                            ),
                          ),
                        ],
                      ),
                    ],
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

class _FooterItem extends StatelessWidget {
  const _FooterItem({required this.label, required this.value});
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Text(
          label,
          style: const TextStyle(fontSize: 10, color: AppColors.paperInk),
        ),
        const SizedBox(height: 2),
        Text(
          value,
          style: const TextStyle(
            fontSize: 11.5,
            fontWeight: FontWeight.w600,
            color: AppColors.paperInk,
          ),
        ),
      ],
    );
  }
}

class _Corner extends StatelessWidget {
  const _Corner({required this.color, required this.flip});
  final Color color;
  final bool flip;

  @override
  Widget build(BuildContext context) {
    return ClipPath(
      clipper: _TriangleClipper(flip),
      child: Container(
        width: 84,
        height: 84,
        decoration: BoxDecoration(
          gradient: LinearGradient(
            colors: [color, color.withValues(alpha: 0.6)],
          ),
        ),
      ),
    );
  }
}

class _TriangleClipper extends CustomClipper<Path> {
  _TriangleClipper(this.flip);
  final bool flip;

  @override
  Path getClip(Size s) => flip
      ? (Path()
          ..moveTo(0, 0)
          ..lineTo(s.width, s.height)
          ..lineTo(0, s.height)
          ..close())
      : (Path()
          ..moveTo(0, 0)
          ..lineTo(s.width, 0)
          ..lineTo(s.width, s.height)
          ..close());

  @override
  bool shouldReclip(_TriangleClipper old) => old.flip != flip;
}

class CertificateSeal extends StatelessWidget {
  const CertificateSeal({super.key, this.size = 84});

  final double size;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        gradient: const RadialGradient(
          colors: [AppColors.goldLight, AppColors.gold, AppColors.goldDark],
        ),
        border: Border.all(color: AppColors.goldLight, width: size * 0.05),
        boxShadow: const [BoxShadow(color: Color(0x33D4930B), blurRadius: 10)],
      ),
      child: Icon(
        Icons.workspace_premium_rounded,
        color: Colors.white,
        size: size * 0.5,
      ),
    );
  }
}
