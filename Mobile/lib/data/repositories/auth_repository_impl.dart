import 'dart:async';

import 'package:flutter/foundation.dart';

import '../../core/errors/error_handler.dart';
import '../../core/errors/failures.dart';
import '../../core/utils/validators.dart';
import '../../domain/entities/user.dart';
import '../../domain/repositories/auth_repository.dart';
import '../datasources/local/auth_local_data_source.dart';
import '../datasources/local/hive_database.dart';
import '../datasources/local/preferences_data_source.dart';
import '../datasources/remote/api_client.dart';
import '../models/user_model.dart';
import '../sync/record_codecs.dart';
import '../sync/sync_engine.dart';

/// Accounts live in PostgreSQL. The phone signs in through the API, keeps only the two sign-in tokens in secure
/// storage and a copy of the profile so the app opens at once, and loads everything else from the server.
class AuthRepositoryImpl implements AuthRepository {
  AuthRepositoryImpl(
    this._local,
    this._prefs, {
    required this._api,
    required this._sync,
    required this._db,
  });

  final AuthLocalDataSource _local;
  final PreferencesDataSource _prefs;
  final ApiClient _api;
  final SyncEngine _sync;
  final HiveDatabase _db;

  static const _wrongLogin = 'Incorrect email or password.';
  static const _loadTimeout = Duration(seconds: 8);

  @override
  Future<AppUser?> getCurrentUser() => guardStorage(() async {
    final id = _prefs.currentUserId;
    if (!_prefs.isLoggedIn || id == null) return null;
    final user = _local.getUserById(id);
    if (user == null) await _prefs.clearSession();
    return user;
  });

  @override
  Future<AppUser?> restoreSession() async {
    await _api.session.load();
    if (!_prefs.rememberLogin || !_api.session.isSignedIn) {
      await _forgetSignIn();
      return null;
    }
    var user = await getCurrentUser();
    if (user == null) {
      // the phone's copy is gone (cleared storage): fetch the profile again
      try {
        user = await _loadProfile(null).timeout(_loadTimeout);
        await _local.saveUser(UserModel.fromEntity(user));
        await _prefs.saveSession(user.id);
      } on Object {
        return null;
      }
    }
    _sync.start(user.id);
    // show the saved copy now, bring it up to date in a moment
    unawaited(_refreshInBackground());
    return user;
  }

  @override
  Future<void> refreshProfile() async {
    try {
      final cached = await getCurrentUser();
      if (cached == null) return;
      final fresh = await _loadProfile(cached).timeout(_loadTimeout);
      await _local.saveUser(UserModel.fromEntity(fresh));
    } on Object catch (e) {
      debugPrint('Profile not refreshed: $e');
    }
  }

  Future<void> _refreshInBackground() async {
    await refreshProfile();
    try {
      await _sync.sync();
    } on Object catch (e) {
      debugPrint('Data not refreshed: $e');
    }
  }

  @override
  Future<AppUser> login({
    required String identifier,
    required String password,
    required bool rememberMe,
  }) => guardApi(() async {
    final email = identifier.trim().toLowerCase();
    if (!Validators.isEmail(email)) {
      throw const ValidationFailure(
        'Sign in with the email address of your account.',
      );
    }
    final data = await _api.post(
      '/auth/login',
      body: {'email': email, 'password': password},
      auth: false,
    );
    final tokens = data as Map<String, dynamic>;
    await _api.session.save(
      access: tokens['accessToken'] as String,
      refresh: tokens['refreshToken'] as String,
    );
    final userId = (tokens['user'] as Map)['id'] as String;
    // a different person on this phone: nothing of the last one may stay in view
    final previous = _prefs.currentUserId;
    if (previous != null && previous != userId) await _db.clearUserData();

    final AppUser user;
    try {
      user = await _loadProfile(_local.getUserById(userId));
    } on Object {
      await _api.session.clear(); // signed in on the server but could not finish here: start over
      rethrow;
    }
    await _local.saveUser(UserModel.fromEntity(user));
    await _prefs.saveSession(user.id);
    await _prefs.setRememberLogin(rememberMe);
    await _prefs.setLastLoginIdentifier(rememberMe ? email : null);

    // a fresh sign-in loads everything from PostgreSQL
    _sync.start(user.id);
    await _sync.forgetCursor();
    try {
      await _sync.sync().timeout(_loadTimeout);
    } on Object catch (e) {
      debugPrint('Sign-in data load incomplete: $e');
    }
    return _local.getUserById(user.id) ?? user;
  }, wrongLogin: _wrongLogin);

  @override
  Future<AppUser> register({
    required String fullName,
    required String email,
    required String phone,
    required String password,
  }) => guardApi(() async {
    final data = await _api.post(
      '/auth/register',
      body: {
        'email': email.trim().toLowerCase(),
        'password': password,
        'fullName': fullName.trim(),
        if (phone.trim().isNotEmpty) 'phone': phone.trim(),
      },
      auth: false,
    ) as Map<String, dynamic>;
    // the app sends people to the sign-in screen after registering: end the session this call opened
    final access = data['accessToken'] as String?;
    final refresh = data['refreshToken'] as String?;
    if (access != null && refresh != null) {
      await _api.session.save(access: access, refresh: refresh);
      try {
        await _api.post('/auth/logout', body: {'refreshToken': refresh});
      } on ApiException {
        // the tokens expire by themselves
      }
      await _api.session.clear();
    }
    await _prefs.setLastLoginIdentifier(email.trim().toLowerCase());
    final profile = (data['user'] as Map?)?.cast<String, dynamic>() ?? const {};
    return _fromServer({
      'id': profile['id'] ?? '',
      'email': profile['email'] ?? email,
      'fullName': profile['fullName'] ?? fullName,
      'phone': phone,
    }, null);
  });

  @override
  Future<AppUser> loginWithSocial({
    required String email,
    required String fullName,
    required String provider,
    String? phone,
  }) => throw const ValidationFailure(
    'Social sign-in is not set up on the server yet. Please use your email and password.',
  );

  @override
  Future<void> logout() => guardStorage(() async {
    // send what is still waiting, then leave; the server revokes this phone's sign-in
    try {
      await _sync.flush().timeout(const Duration(seconds: 5));
    } on Object catch (e) {
      debugPrint('Some changes could not be sent before signing out: $e');
    }
    final refresh = _api.session.refreshToken;
    try {
      await _api
          .post('/auth/logout', body: {'refreshToken': ?refresh})
          .timeout(const Duration(seconds: 5));
    } on Object catch (e) {
      debugPrint('The server was not told about the sign-out: $e');
    }
    await _forgetSignIn();
  });

  /// Ends the sign-in on this phone and empties the copy of the person's data. The outbox stays (unsent changes
  /// are sent at the next sign-in); the "loaded up to here" mark goes, so the next sign-in loads everything.
  Future<void> _forgetSignIn() async {
    await _sync.forgetCursor();
    _sync.stop();
    await _api.session.clear();
    await _prefs.clearSession();
    await _db.clearUserData();
  }

  @override
  Future<AppUser> updateProfile(AppUser user) => guardApi(() async {
    final existing = _local.getUserById(user.id);
    if (existing == null) throw const NotFoundFailure('User not found.');
    if (user.email.trim().toLowerCase() != existing.email.toLowerCase()) {
      throw const ValidationFailure(
        'Your email address is your sign-in and cannot be changed here.',
      );
    }

    final data = await _api.patch(
      '/users/profile',
      body: {
        'fullName': user.fullName.trim(),
        if (user.phone.trim().isNotEmpty) 'phone': user.phone.trim(),
        'location': user.location,
        'bio': user.bio,
      },
    ) as Map<String, dynamic>;

    // what the API's profile does not have goes in the person's records
    final extras = Codec.profileExtras(
      department: user.department,
      jobTitle: user.jobTitle,
      employeeId: user.employeeId,
      avatarColorIndex: user.avatarColorIndex,
    );
    await _sync.put(Collections.profile, 'me', extras);
    final photo = user.photo;
    if (photo != null) {
      await _sync.put(Collections.photo, 'me', Codec.photo(photo));
    } else if (existing.photo != null) {
      await _sync.remove(Collections.photo, 'me');
    }

    final saved = UserModel.fromEntity(
      existing.copyWith(
        fullName: data['fullName'] as String? ?? user.fullName,
        phone: data['phone'] as String? ?? user.phone,
        location: data['location'] as String? ?? user.location,
        bio: data['bio'] as String? ?? user.bio,
        department: user.department,
        jobTitle: user.jobTitle,
        employeeId: user.employeeId,
        avatarColorIndex: user.avatarColorIndex,
        photo: user.photo,
        removePhoto: user.photo == null,
        organization: user.organization,
        organizationId: user.organizationId,
      ),
    );
    await _local.saveUser(saved);
    return saved;
  });

  @override
  Future<void> changePassword({
    required String userId,
    required String currentPassword,
    required String newPassword,
  }) => guardApi(() async {
    final data = await _api.post(
      '/auth/change-password',
      body: {'currentPassword': currentPassword, 'newPassword': newPassword},
    );
    // the server ends every sign-in, this one included, and hands this phone its new tokens
    if (data is Map &&
        data['accessToken'] is String &&
        data['refreshToken'] is String) {
      await _api.session.save(
        access: data['accessToken'] as String,
        refresh: data['refreshToken'] as String,
      );
    }
  });

  @override
  Future<String> requestPasswordReset(String email) => guardApi(() async {
    final data = await _api.post(
      '/auth/forgot-password',
      body: {'email': email.trim().toLowerCase()},
      auth: false,
    );
    // the server only hands the code back in development; otherwise it is sent by email
    final token = data is Map ? data['resetToken'] : null;
    return token is String ? token : '';
  });

  @override
  Future<void> resetPassword({
    required String email,
    required String code,
    required String newPassword,
  }) => guardApi(() async {
    await _api.post(
      '/auth/reset-password',
      body: {'token': code.trim(), 'newPassword': newPassword},
      auth: false,
    );
  });

  @override
  Future<String?> lastLoginIdentifier() async => _prefs.lastLoginIdentifier;

  /// Asks the server who this is and turns the answer into the app's user.
  Future<AppUser> _loadProfile(AppUser? cached) async {
    final me = await _api.get('/auth/me') as Map<String, dynamic>;
    return _fromServer(me, cached);
  }

  AppUser _fromServer(Map<String, dynamic> me, AppUser? cached) {
    final memberships = [
      for (final m in (me['memberships'] as List? ?? const []))
        if (m is Map) m.cast<String, dynamic>(),
    ];
    final first = memberships.isEmpty ? null : memberships.first;
    final roles = [
      for (final r in (me['roles'] as List? ?? const [])) r.toString(),
      if (first?['role'] != null) first!['role'].toString(),
    ];
    final id = me['id'] as String? ?? cached?.id ?? '';
    return UserModel(
      id: id,
      fullName: me['fullName'] as String? ?? cached?.fullName ?? '',
      email: me['email'] as String? ?? cached?.email ?? '',
      phone: me['phone'] as String? ?? cached?.phone ?? '',
      passwordHash: '',
      createdAt: cached?.createdAt ?? DateTime.now(),
      role: _roleOf(roles, me['isSuperAdmin'] == true),
      organization: first?['organizationName'] as String? ?? '',
      department:
          (first?['departmentName'] as String?) ?? cached?.department ?? '',
      jobTitle: cached?.jobTitle ?? '',
      location: me['location'] as String? ?? cached?.location ?? '',
      bio: me['bio'] as String? ?? cached?.bio ?? '',
      avatarColorIndex: cached?.avatarColorIndex ?? (id.hashCode.abs() % 6),
      organizationId: first?['organizationId'] as String?,
      employeeId: cached?.employeeId ?? '',
      photo: cached?.photo,
    );
  }

  static UserRole _roleOf(List<String> roles, bool superAdmin) {
    if (superAdmin ||
        roles.any(
          (r) => r == 'platform_admin' || r == 'org_admin' || r == 'hr_manager',
        )) {
      return UserRole.admin;
    }
    if (roles.contains('trainer')) return UserRole.instructor;
    return UserRole.learner;
  }
}
