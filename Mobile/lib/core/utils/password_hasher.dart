import 'dart:convert';
import 'dart:math';

import 'package:crypto/crypto.dart';

class PasswordHasher {
  PasswordHasher._();

  static String hash(String password, {String? salt}) {
    final s = salt ?? _randomSalt();
    final digest = sha256.convert(utf8.encode('$s:$password'));
    return '$s\$${digest.toString()}';
  }

  static bool verify(String password, String stored) {
    final idx = stored.indexOf(r'$');
    if (idx <= 0) return false;
    final salt = stored.substring(0, idx);
    return hash(password, salt: salt) == stored;
  }

  static String _randomSalt() {
    final r = Random.secure();
    return base64Url.encode(List<int>.generate(12, (_) => r.nextInt(256)));
  }
}
