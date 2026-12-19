import 'dart:math';

class IdGenerator {
  IdGenerator._();

  static final Random _random = Random();

  static String generate([String prefix = 'id']) {
    final time = DateTime.now().microsecondsSinceEpoch.toRadixString(36);
    final rand = _random.nextInt(0x7fffffff).toRadixString(36);
    return '${prefix}_$time$rand';
  }

  static String composite(String userId, String courseId) =>
      '${userId}__$courseId';
}
