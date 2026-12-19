import 'package:flutter/material.dart';

import '../../../../core/constants/app_assets.dart';
import '../../../../core/theme/app_palette.dart';

class LoginIllustration extends StatelessWidget {
  const LoginIllustration({super.key, this.size = 170});

  final double size;

  static const double _aspect = 171 / 229;

  @override
  Widget build(BuildContext context) {
    final image = Image.asset(
      AppAssets.loginIllustration,
      width: size,
      height: size / _aspect,
      fit: BoxFit.contain,
      filterQuality: FilterQuality.medium,
      semanticLabel: 'Student learning on a tablet',
    );

    return ShaderMask(
      blendMode: BlendMode.dstIn,
      shaderCallback: (rect) => const LinearGradient(
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
        colors: [
          Colors.transparent,
          Colors.white,
          Colors.white,
          Colors.transparent,
        ],
        stops: [0, 0.06, 0.92, 1],
      ).createShader(rect),
      child: ShaderMask(
        blendMode: BlendMode.dstIn,
        shaderCallback: (rect) => const LinearGradient(
          colors: [
            Colors.transparent,
            Colors.white,
            Colors.white,
            Colors.transparent,
          ],
          stops: [0, 0.06, 0.94, 1],
        ).createShader(rect),
        child: context.isDark
            ? ClipRRect(borderRadius: BorderRadius.circular(20), child: image)
            : image,
      ),
    );
  }
}
