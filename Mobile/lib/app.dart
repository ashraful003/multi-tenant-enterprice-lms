import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'core/constants/app_constants.dart';
import 'core/routes/app_router.dart';
import 'core/theme/app_theme.dart';
import 'presentation/controllers/settings_controller.dart';
import 'presentation/controllers/sync_controller.dart';

class ProshikhonApp extends ConsumerStatefulWidget {
  const ProshikhonApp({super.key});

  @override
  ConsumerState<ProshikhonApp> createState() => _ProshikhonAppState();
}

class _ProshikhonAppState extends ConsumerState<ProshikhonApp>
    with WidgetsBindingObserver {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  /// Back in the app: send what was waiting and load what changed on the server.
  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) syncNow(ref);
  }

  @override
  Widget build(BuildContext context) {
    ref.watch(syncWiringProvider);
    final router = ref.watch(routerProvider);
    final themeMode = ref.watch(themeModeProvider);
    final textScale = ref.watch(
      settingsControllerProvider.select(
        (s) => s.learningPreferences.textScalePercent / 100,
      ),
    );

    return MaterialApp.router(
      title: AppConstants.appName,
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light,
      darkTheme: AppTheme.dark,
      themeMode: themeMode,
      routerConfig: router,
      builder: (context, child) {
        final media = MediaQuery.of(context);
        final system = media.textScaler.scale(1);
        return MediaQuery(
          data: media.copyWith(
            textScaler: TextScaler.linear((system * textScale).clamp(0.0, 1.3)),
          ),
          child: child!,
        );
      },
    );
  }
}
