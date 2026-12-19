import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/constants/app_constants.dart';
import '../../core/routes/app_routes.dart';
import '../providers/usecase_providers.dart';
import 'auth_controller.dart';

final appStartProvider = FutureProvider.autoDispose<String>((ref) async {
  final minimumSplash = Future<void>.delayed(AppConstants.splashDelay);

  final user = await ref.read(authControllerProvider.future);
  final onboarded = ref.read(checkOnboardingStatusProvider)();
  await minimumSplash;

  if (!onboarded) return AppRoutes.onboarding;
  return user == null ? AppRoutes.login : AppRoutes.home;
});
