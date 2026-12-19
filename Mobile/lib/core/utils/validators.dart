import '../constants/app_constants.dart';

class Validators {
  Validators._();

  static final RegExp _email = RegExp(r'^[\w.+-]+@[\w-]+(\.[\w-]+)+$');

  static final RegExp _bdPhone = RegExp(r'^(?:\+?88)?01[3-9]\d{8}$');

  static String? required(String? value, [String field = 'This field']) {
    if (value == null || value.trim().isEmpty) return '$field is required';
    return null;
  }

  static String? fullName(String? value) {
    final v = value?.trim() ?? '';
    if (v.isEmpty) return 'Full name is required';
    if (v.length < 3) return 'Name must be at least 3 characters';
    return null;
  }

  static String? email(String? value) {
    final v = value?.trim() ?? '';
    if (v.isEmpty) return 'Email is required';
    if (!_email.hasMatch(v)) return 'Enter a valid email address';
    return null;
  }

  static String? phone(String? value) {
    final v = normalizePhone(value ?? '');
    if (v.isEmpty) return 'Phone number is required';
    if (!_bdPhone.hasMatch(v)) {
      return 'Enter a valid mobile number (01XXXXXXXXX)';
    }
    return null;
  }

  static String? emailOrPhone(String? value) {
    final v = value?.trim() ?? '';
    if (v.isEmpty) return 'Email or phone is required';
    if (isEmail(v) || _bdPhone.hasMatch(normalizePhone(v))) return null;
    return 'Enter a valid email or mobile number';
  }

  static String? loginPassword(String? value) {
    if (value == null || value.isEmpty) return 'Password is required';
    return null;
  }

  static String? password(String? value) {
    final v = value ?? '';
    if (v.isEmpty) return 'Password is required';
    if (!PasswordRules.isStrong(v)) {
      return 'Use ${AppConstants.minPasswordLength}+ characters with upper, '
          'lower case letters and a number';
    }
    return null;
  }

  static String? newPassword(String? value) {
    final v = value ?? '';
    if (v.isEmpty) return 'New password is required';
    if (!PasswordRules.meetsChangeRules(v)) {
      return 'Meet all the password requirements below';
    }
    return null;
  }

  static String? confirmPassword(String? value, String original) {
    if (value == null || value.isEmpty) return 'Please confirm your password';
    if (value != original) return 'Passwords do not match';
    return null;
  }

  static bool isEmail(String value) => _email.hasMatch(value.trim());

  static String normalizePhone(String value) =>
      value.replaceAll(RegExp(r'[\s-]'), '').trim();
}

class PasswordRules {
  PasswordRules._();

  static bool hasMinLength(String v) =>
      v.length >= AppConstants.minPasswordLength;
  static bool hasUpper(String v) => v.contains(RegExp(r'[A-Z]'));
  static bool hasLower(String v) => v.contains(RegExp(r'[a-z]'));
  static bool hasDigit(String v) => v.contains(RegExp(r'\d'));
  static bool hasSpecial(String v) =>
      v.contains(RegExp(r'[!@#$%^&*(),.?":{}|<>_\-+=~`\[\]\\/;]'));

  static bool isStrong(String v) =>
      hasMinLength(v) && hasUpper(v) && hasLower(v) && hasDigit(v);

  static bool meetsChangeRules(String v) =>
      hasMinLength(v) && hasUpper(v) && hasDigit(v) && hasSpecial(v);

  static int score(String v) {
    if (v.isEmpty) return 0;
    var s = 0;
    if (hasMinLength(v)) s++;
    if (hasUpper(v) && hasLower(v)) s++;
    if (hasDigit(v)) s++;
    if (hasSpecial(v)) s++;
    return s;
  }
}
