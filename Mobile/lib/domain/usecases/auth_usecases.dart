import '../../core/errors/failures.dart';
import '../../core/utils/validators.dart';
import '../entities/user.dart';
import '../repositories/auth_repository.dart';
import '../repositories/notification_repository.dart';

class GetCurrentUser {
  const GetCurrentUser(this._repo);
  final AuthRepository _repo;

  Future<AppUser?> call() => _repo.getCurrentUser();
}

class RestoreSession {
  const RestoreSession(this._repo);
  final AuthRepository _repo;

  Future<AppUser?> call() => _repo.restoreSession();
}

class LoginUser {
  const LoginUser(this._repo, this._notifications);
  final AuthRepository _repo;
  final NotificationRepository _notifications;

  Future<AppUser> call({
    required String identifier,
    required String password,
    bool rememberMe = true,
  }) async {
    if (Validators.emailOrPhone(identifier) != null) {
      throw const ValidationFailure('Enter a valid email or mobile number.');
    }
    if (password.isEmpty) {
      throw const ValidationFailure('Password is required.');
    }
    final user = await _repo.login(
      identifier: identifier.trim(),
      password: password,
      rememberMe: rememberMe,
    );
    await _notifications.ensureSeeded(user.id);
    return user;
  }
}

class RegisterUser {
  const RegisterUser(this._repo, this._notifications);
  final AuthRepository _repo;
  final NotificationRepository _notifications;

  Future<AppUser> call({
    required String fullName,
    required String email,
    required String phone,
    required String password,
    required String confirmPassword,
  }) async {
    final error =
        Validators.fullName(fullName) ??
        Validators.email(email) ??
        Validators.phone(phone) ??
        Validators.password(password) ??
        Validators.confirmPassword(confirmPassword, password);
    if (error != null) throw ValidationFailure(error);

    final user = await _repo.register(
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      phone: Validators.normalizePhone(phone),
      password: password,
    );
    await _notifications.ensureSeeded(user.id);
    return user;
  }
}

class LoginWithSocial {
  const LoginWithSocial(this._repo, this._notifications);
  final AuthRepository _repo;
  final NotificationRepository _notifications;

  Future<AppUser> call({
    required String email,
    required String fullName,
    required String provider,
    String? phone,
  }) async {
    if (Validators.email(email) != null) {
      throw const ValidationFailure('Enter a valid email address.');
    }
    final user = await _repo.loginWithSocial(
      email: email.trim().toLowerCase(),
      fullName: fullName.trim(),
      provider: provider,
      phone: phone,
    );
    await _notifications.ensureSeeded(user.id);
    return user;
  }
}

class LogoutUser {
  const LogoutUser(this._repo);
  final AuthRepository _repo;

  Future<void> call() => _repo.logout();
}

class UpdateProfile {
  const UpdateProfile(this._repo);
  final AuthRepository _repo;

  Future<AppUser> call(AppUser user) {
    final error =
        Validators.fullName(user.fullName) ??
        Validators.email(user.email) ??
        (user.phone.isEmpty ? null : Validators.phone(user.phone));
    if (error != null) throw ValidationFailure(error);
    return _repo.updateProfile(user);
  }
}

class ChangePassword {
  const ChangePassword(this._repo);
  final AuthRepository _repo;

  Future<void> call({
    required String userId,
    required String currentPassword,
    required String newPassword,
    required String confirmPassword,
  }) {
    if (currentPassword.isEmpty) {
      throw const ValidationFailure('Enter your current password.');
    }
    final error =
        Validators.newPassword(newPassword) ??
        Validators.confirmPassword(confirmPassword, newPassword);
    if (error != null) throw ValidationFailure(error);
    if (currentPassword == newPassword) {
      throw const ValidationFailure(
        'New password must be different from the current one.',
      );
    }
    return _repo.changePassword(
      userId: userId,
      currentPassword: currentPassword,
      newPassword: newPassword,
    );
  }
}

class RequestPasswordReset {
  const RequestPasswordReset(this._repo);
  final AuthRepository _repo;

  Future<String> call(String email) {
    final error = Validators.email(email);
    if (error != null) throw ValidationFailure(error);
    return _repo.requestPasswordReset(email.trim().toLowerCase());
  }
}

class ResetPassword {
  const ResetPassword(this._repo);
  final AuthRepository _repo;

  Future<void> call({
    required String email,
    required String code,
    required String newPassword,
    required String confirmPassword,
  }) {
    if (code.trim().length < 6) {
      throw const ValidationFailure('Enter the reset code.');
    }
    final error =
        Validators.password(newPassword) ??
        Validators.confirmPassword(confirmPassword, newPassword);
    if (error != null) throw ValidationFailure(error);
    return _repo.resetPassword(
      email: email.trim().toLowerCase(),
      code: code.trim(),
      newPassword: newPassword,
    );
  }
}

class GetLastLoginIdentifier {
  const GetLastLoginIdentifier(this._repo);
  final AuthRepository _repo;

  Future<String?> call() => _repo.lastLoginIdentifier();
}
