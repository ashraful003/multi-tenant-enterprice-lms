import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Where the sign-in tokens are kept. The phone uses its secure storage; tests use memory.
abstract class TokenStore {
  Future<String?> read(String key);
  Future<void> write(String key, String? value);
}

class SecureTokenStore implements TokenStore {
  SecureTokenStore([FlutterSecureStorage? storage])
    : _storage = storage ?? const FlutterSecureStorage();

  final FlutterSecureStorage _storage;

  @override
  Future<String?> read(String key) => _storage.read(key: key);

  @override
  Future<void> write(String key, String? value) => value == null
      ? _storage.delete(key: key)
      : _storage.write(key: key, value: value);
}

class MemoryTokenStore implements TokenStore {
  final Map<String, String> values = {};

  @override
  Future<String?> read(String key) async => values[key];

  @override
  Future<void> write(String key, String? value) async =>
      value == null ? values.remove(key) : values[key] = value;
}

/// The person's sign-in on this phone: a short-lived access token and the long-lived refresh token that renews it.
/// Nothing but these two strings is kept; every other piece of data is loaded from PostgreSQL through the API.
class AuthSession {
  AuthSession(this._store);

  static const _accessKey = 'proshikhon.access';
  static const _refreshKey = 'proshikhon.refresh';

  final TokenStore _store;
  String? _access;
  String? _refresh;

  String? get accessToken => _access;
  String? get refreshToken => _refresh;
  bool get isSignedIn => (_refresh ?? '').isNotEmpty;

  Future<void> load() async {
    _access = await _store.read(_accessKey);
    _refresh = await _store.read(_refreshKey);
  }

  Future<void> save({required String access, required String refresh}) async {
    _access = access;
    _refresh = refresh;
    await _store.write(_accessKey, access);
    await _store.write(_refreshKey, refresh);
  }

  Future<void> clear() async {
    _access = null;
    _refresh = null;
    await _store.write(_accessKey, null);
    await _store.write(_refreshKey, null);
  }
}
