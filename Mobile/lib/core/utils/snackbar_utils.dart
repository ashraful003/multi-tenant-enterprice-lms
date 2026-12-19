import 'package:flutter/material.dart';

import '../theme/app_palette.dart';

enum SnackType { info, success, error }

extension SnackbarContext on BuildContext {
  void showSnack(String message, {SnackType type = SnackType.info}) {
    final palette = this.palette;
    final icon = switch (type) {
      SnackType.success => Icons.check_circle_rounded,
      SnackType.error => Icons.error_rounded,
      SnackType.info => Icons.info_rounded,
    };
    final color = switch (type) {
      SnackType.success => palette.success,
      SnackType.error => palette.error,
      SnackType.info => Colors.white,
    };
    ScaffoldMessenger.of(this)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Row(
            children: [
              Icon(icon, color: color, size: 20),
              const SizedBox(width: 12),
              Expanded(child: Text(message)),
            ],
          ),
        ),
      );
  }
}
