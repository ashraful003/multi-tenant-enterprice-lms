import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

import '../../../core/errors/exceptions.dart';
import 'auth_session.dart';

export '../../../core/errors/exceptions.dart' show ApiException;

/// Talks to the NestJS API. Sends the access token, renews it with the refresh token when it has run out, and
/// unwraps the `{ success, data }` envelope.
class ApiClient {
  ApiClient({
    String? baseUrl,
    http.Client? client,
    AuthSession? session,
    this.timeout = const Duration(seconds: 20),
  }) : baseUrl = (baseUrl ?? defaultBaseUrl()).replaceFirst(RegExp(r'/+$'), ''),
       _client = client ?? http.Client(),
       session = session ?? AuthSession(MemoryTokenStore());

  final String baseUrl;
  final http.Client _client;
  final AuthSession session;
  final Duration timeout;

  /// Called once when the server no longer accepts the saved sign-in (for example after a password change on
  /// another device), so the app can send the person back to the sign-in screen.
  Future<void> Function()? onSessionExpired;

  Future<bool>? _refreshing;

  /// `--dart-define=API_URL=http://192.168.0.10:4100/api/v1` points a build at another computer.
  static String defaultBaseUrl() {
    const configured = String.fromEnvironment('API_URL');
    if (configured.isNotEmpty) return configured;
    if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
      // the Android emulator reaches the computer it runs on as 10.0.2.2
      return 'http://10.0.2.2:4000/api/v1';
    }
    return 'http://localhost:4000/api/v1';
  }

  Future<dynamic> get(
    String path, {
    Map<String, String>? queryParams,
    bool auth = true,
  }) => _send('GET', path, query: queryParams, auth: auth);

  Future<dynamic> post(String path, {Object? body, bool auth = true}) =>
      _send('POST', path, body: body, auth: auth);

  Future<dynamic> put(String path, {Object? body, bool auth = true}) =>
      _send('PUT', path, body: body, auth: auth);

  Future<dynamic> patch(String path, {Object? body, bool auth = true}) =>
      _send('PATCH', path, body: body, auth: auth);

  Future<dynamic> delete(String path, {bool auth = true}) =>
      _send('DELETE', path, auth: auth);

  /// A request for anything other than JSON (a file download). Same sign-in handling; the raw response comes back.
  Future<http.Response> raw(
    String method,
    String path, {
    Object? body,
    Map<String, String>? query,
  }) => _roundTrip(
    method,
    path,
    body: body,
    query: query,
    auth: true,
    retry: true,
  );

  Future<dynamic> _send(
    String method,
    String path, {
    Object? body,
    Map<String, String>? query,
    bool auth = true,
  }) async {
    final response = await _roundTrip(
      method,
      path,
      body: body,
      query: query,
      auth: auth,
      retry: true,
    );
    return _decode(response);
  }

  Future<http.Response> _roundTrip(
    String method,
    String path, {
    Object? body,
    Map<String, String>? query,
    required bool auth,
    required bool retry,
  }) async {
    final uri = Uri.parse('$baseUrl$path').replace(queryParameters: query);
    final headers = <String, String>{'Accept': 'application/json'};
    if (body != null) headers['Content-Type'] = 'application/json';
    final token = session.accessToken;
    if (auth && token != null && token.isNotEmpty) {
      headers['Authorization'] = 'Bearer $token';
    }

    final http.Response response;
    try {
      final request = http.Request(method, uri)..headers.addAll(headers);
      if (body != null) request.body = jsonEncode(body);
      response = await http.Response.fromStream(
        await _client.send(request).timeout(timeout),
      );
    } on TimeoutException {
      throw const ApiException(
        0,
        'The server did not answer in time. Check your connection.',
      );
    } on http.ClientException catch (e) {
      throw ApiException(0, 'Could not reach the server. ${e.message}');
    } on Exception catch (e) {
      throw ApiException(0, 'Could not reach the server. $e');
    }

    if (response.statusCode == 401 && auth && retry && session.isSignedIn) {
      if (await _refresh()) {
        return _roundTrip(
          method,
          path,
          body: body,
          query: query,
          auth: auth,
          retry: false,
        );
      }
    }
    return response;
  }

  /// Asks for a fresh access token now (after something the token carries has changed, such as the organization).
  Future<bool> renewTokens() =>
      session.isSignedIn ? _refresh() : Future.value(false);

  /// One renewal at a time, however many requests ran out together.
  Future<bool> _refresh() =>
      _refreshing ??= _doRefresh().whenComplete(() => _refreshing = null);

  Future<bool> _doRefresh() async {
    final refresh = session.refreshToken;
    if (refresh == null || refresh.isEmpty) return false;
    try {
      final response = await http.Response.fromStream(
        await _client
            .send(
              http.Request('POST', Uri.parse('$baseUrl/auth/refresh'))
                ..headers.addAll({
                  'Content-Type': 'application/json',
                  'Accept': 'application/json',
                })
                ..body = jsonEncode({'refreshToken': refresh}),
            )
            .timeout(timeout),
      );
      if (response.statusCode >= 200 && response.statusCode < 300) {
        final data =
            (jsonDecode(response.body) as Map<String, dynamic>)['data']
                as Map<String, dynamic>?;
        final access = data?['accessToken']?.toString();
        final next = data?['refreshToken']?.toString();
        if (access != null && next != null) {
          await session.save(access: access, refresh: next);
          return true;
        }
      }
      // the server said no (revoked or expired): the sign-in is over
      if (response.statusCode == 401 || response.statusCode == 403) {
        await session.clear();
        await onSessionExpired?.call();
      }
      return false;
    } on Exception {
      // no connection: keep the sign-in, try again later
      return false;
    }
  }

  dynamic _decode(http.Response response) {
    final ok = response.statusCode >= 200 && response.statusCode < 300;
    dynamic decoded;
    if (response.body.isNotEmpty) {
      try {
        decoded = jsonDecode(response.body);
      } on FormatException {
        decoded = null;
      }
    }
    if (!ok) {
      var message = 'The server refused the request (${response.statusCode}).';
      var code = '';
      if (decoded is Map<String, dynamic>) {
        final text = decoded['message'];
        if (text is String && text.isNotEmpty) message = text;
        final error = decoded['error'];
        if (error is Map<String, dynamic>) {
          code = error['code']?.toString() ?? '';
          // a rejected form: say which field and why, not just "validation failed"
          final details = error['details'];
          if (details is List && details.isNotEmpty) {
            final reasons = <String>{
              for (final d in details)
                if (d is Map && d['message'] is String) d['message'] as String,
            };
            if (reasons.isNotEmpty) message = reasons.take(2).join('. ');
          }
          final detail = error['message'];
          if (detail is String && detail.isNotEmpty && text is! String) {
            message = detail;
          }
        }
      }
      throw ApiException(response.statusCode, message, code: code);
    }
    if (decoded is Map<String, dynamic> && decoded.containsKey('data')) {
      return decoded['data'];
    }
    return decoded;
  }
}
