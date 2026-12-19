import '../entities/user.dart';

abstract class AuthRepository {
  Future<AppUser?> getCurrentUser();

  Future<AppUser?> restoreSession();

  /// Loads the profile again, in case it was changed on the website; keeps the saved copy when it cannot.
  Future<void> refreshProfile();

  Future<AppUser> login({
    required String identifier,
    required String password,
    required bool rememberMe,
  });

  Future<AppUser> register({
    required String fullName,
    required String email,
    required String phone,
    required String password,
  });

  Future<AppUser> loginWithSocial({
    required String email,
    required String fullName,
    required String provider,
    String? phone,
  });

  Future<void> logout();

  Future<AppUser> updateProfile(AppUser user);

  Future<void> changePassword({
    required String userId,
    required String currentPassword,
    required String newPassword,
  });

  Future<String> requestPasswordReset(String email);

  Future<void> resetPassword({
    required String email,
    required String code,
    required String newPassword,
  });

  Future<String?> lastLoginIdentifier();
}
