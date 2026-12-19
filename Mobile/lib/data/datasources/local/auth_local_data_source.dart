import '../../../core/errors/exceptions.dart';
import '../../models/user_model.dart';
import 'hive_database.dart';

class AuthLocalDataSource {
  AuthLocalDataSource(this._db);

  final HiveDatabase _db;

  final Map<String, (String, DateTime)> _resetCodes = {};

  UserModel? getUserById(String id) => _db.users.get(id);

  UserModel? findByEmail(String email) {
    final e = email.trim().toLowerCase();
    return _db.users.values
        .where((u) => u.email.toLowerCase() == e)
        .firstOrNull;
  }

  UserModel? findByPhone(String phone) =>
      _db.users.values.where((u) => u.phone == phone).firstOrNull;

  Future<void> saveUser(UserModel user) async {
    try {
      await _db.users.put(user.id, user);
    } catch (e) {
      throw LocalStorageException('Could not save the user profile.', e);
    }
  }

  void saveResetCode(String email, String code) {
    _resetCodes[email] = (
      code,
      DateTime.now().add(const Duration(minutes: 10)),
    );
  }

  bool consumeResetCode(String email, String code) {
    final entry = _resetCodes[email];
    if (entry == null) return false;
    final (saved, expiry) = entry;
    if (saved != code || DateTime.now().isAfter(expiry)) return false;
    _resetCodes.remove(email);
    return true;
  }
}
