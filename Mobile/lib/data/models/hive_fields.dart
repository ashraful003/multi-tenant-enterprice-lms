import 'package:hive/hive.dart';

extension HiveFieldWriter on BinaryWriter {
  void writeFields(Map<int, Object?> fields) {
    writeByte(fields.length);
    fields.forEach((index, value) {
      writeByte(index);
      write(value);
    });
  }
}

extension HiveFieldReader on BinaryReader {
  Map<int, dynamic> readFields() {
    final count = readByte();
    return {for (var i = 0; i < count; i++) readByte(): read()};
  }
}

extension HiveFieldMap on Map<int, dynamic> {
  String str(int i, [String fallback = '']) => this[i] as String? ?? fallback;
  String? strOrNull(int i) => this[i] as String?;
  int integer(int i, [int fallback = 0]) => this[i] as int? ?? fallback;
  double dbl(int i, [double fallback = 0]) =>
      (this[i] as num?)?.toDouble() ?? fallback;
  bool boolean(int i, [bool fallback = false]) => this[i] as bool? ?? fallback;
  DateTime date(int i) => this[i] as DateTime? ?? DateTime.now();
  DateTime? dateOrNull(int i) => this[i] as DateTime?;
  List<String> strings(int i) =>
      (this[i] as List?)?.cast<String>() ?? const <String>[];
  List<T> list<T>(int i) => (this[i] as List?)?.cast<T>() ?? <T>[];
  Map<String, int> intMap(int i) =>
      (this[i] as Map?)?.cast<String, int>() ?? const <String, int>{};
}
