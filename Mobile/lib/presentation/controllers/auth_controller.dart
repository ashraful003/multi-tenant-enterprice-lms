import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/errors/failures.dart';
import '../../domain/entities/user.dart';
import '../providers/repository_providers.dart';
import '../providers/usecase_providers.dart';

class AuthController extends AsyncNotifier<AppUser?> {
  @override
  Future<AppUser?> build() {
    // the server no longer accepts this phone's sign-in (revoked, or the password was changed elsewhere)
    ref.read(apiClientProvider).onSessionExpired = () async {
      if (!ref.mounted) return;
      await ref.read(logoutUserProvider)();
      state = const AsyncData(null);
    };
    return ref.read(restoreSessionProvider)();
  }

  /// Takes the profile as it is now on the phone (data loaded from the server may have changed it).
  Future<void> refreshFromStorage() async {
    final current = state.value;
    if (current == null) return;
    final stored = await ref.read(authRepositoryProvider).getCurrentUser();
    if (ref.mounted &&
        stored != null &&
        stored.id == current.id &&
        stored != current) {
      state = AsyncData(stored);
    }
  }

  Future<void> login({
    required String identifier,
    required String password,
    required bool rememberMe,
  }) async {
    final user = await ref.read(loginUserProvider)(
      identifier: identifier,
      password: password,
      rememberMe: rememberMe,
    );
    state = AsyncData(user);
  }

  Future<void> loginWithSocial({
    required String email,
    required String fullName,
    required String provider,
    String? phone,
  }) async {
    final user = await ref.read(loginWithSocialProvider)(
      email: email,
      fullName: fullName,
      provider: provider,
      phone: phone,
    );
    state = AsyncData(user);
  }

  Future<void> register({
    required String fullName,
    required String email,
    required String phone,
    required String password,
    required String confirmPassword,
  }) async {
    await ref.read(registerUserProvider)(
      fullName: fullName,
      email: email,
      phone: phone,
      password: password,
      confirmPassword: confirmPassword,
    );
    ref.invalidate(lastLoginIdentifierProvider);
  }

  Future<void> joinOrganization(String organizationId) async {
    final user = state.value;
    if (user == null) throw const AuthFailure('Please sign in again.');
    final updated = await ref.read(joinOrganizationProvider)(
      user: user,
      organizationId: organizationId,
    );
    state = AsyncData(updated);
  }

  Future<void> logout() async {
    await ref.read(logoutUserProvider)();
    state = const AsyncData(null);
  }

  Future<void> updateProfile(AppUser updated) async {
    final user = await ref.read(updateProfileProvider)(updated);
    state = AsyncData(user);
  }

  Future<void> changePassword({
    required String currentPassword,
    required String newPassword,
    required String confirmPassword,
  }) {
    final user = state.value;
    if (user == null) throw const AuthFailure('Please sign in again.');
    return ref.read(changePasswordProvider)(
      userId: user.id,
      currentPassword: currentPassword,
      newPassword: newPassword,
      confirmPassword: confirmPassword,
    );
  }

  Future<String> requestPasswordReset(String email) =>
      ref.read(requestPasswordResetProvider)(email);

  Future<void> resetPassword({
    required String email,
    required String code,
    required String newPassword,
    required String confirmPassword,
  }) => ref.read(resetPasswordProvider)(
    email: email,
    code: code,
    newPassword: newPassword,
    confirmPassword: confirmPassword,
  );
}

final authControllerProvider = AsyncNotifierProvider<AuthController, AppUser?>(
  AuthController.new,
);

final currentUserProvider = Provider<AppUser?>(
  (ref) => ref.watch(authControllerProvider).value,
);

final currentUserIdProvider = Provider<String?>(
  (ref) => ref.watch(currentUserProvider.select((u) => u?.id)),
);

final lastLoginIdentifierProvider = FutureProvider<String?>(
  (ref) => ref.watch(getLastLoginIdentifierProvider)(),
);
