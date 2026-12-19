import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

import 'api_client.dart';
import 'quiz_models.dart';
import 'training_models.dart';

class TrainingException implements Exception {
  TrainingException(this.message, {this.status = 0, this.code});

  final String message;
  final int status;
  final String? code;

  /// Worth sending again later: no network, signed out, throttled or a server fault.
  bool get retryable =>
      status == 0 || status == 401 || status == 429 || status >= 500;

  @override
  String toString() => message;
}

abstract class SessionStore {
  Future<String?> read();
  Future<void> write(String? token);
}

class _NoSession implements SessionStore {
  @override
  Future<String?> read() async => null;

  @override
  Future<void> write(String? token) async {}
}

/// Company training lives on the server, and the server enforces roles and organization checks.
///
/// In the app it shares the app's own sign-in: [TrainingApi.shared] calls the API directly with the same access
/// token as everything else, so there is no second sign-in. The older constructor signs in to the website with a
/// cookie and goes through its `/api/lms` proxy.
class TrainingApi {
  TrainingApi({required this.store, String? baseUrl, http.Client? client})
    : baseUrl = baseUrl ?? defaultBaseUrl(),
      _client = client ?? http.Client(),
      _shared = null;

  TrainingApi.shared(ApiClient api, {http.Client? client})
    : store = _NoSession(),
      baseUrl = api.baseUrl,
      _client = client ?? http.Client(),
      _shared = api;

  final SessionStore store;
  final String baseUrl;
  final http.Client _client;
  final ApiClient? _shared;

  /// True when the app's own sign-in is used (there is nothing to sign in to here).
  bool get usesAppSignIn => _shared != null;
  static const _cookie = 'proshikhon_session';

  static String defaultBaseUrl() {
    const configured = String.fromEnvironment('WEB_URL');
    if (configured.isNotEmpty) return configured;
    // the Android emulator reaches the computer it runs on as 10.0.2.2
    if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
      return 'http://10.0.2.2:3000';
    }
    return 'http://localhost:3000';
  }

  /// Media links name the server as it sees itself; a phone or emulator needs our address for it.
  Uri mediaUri(String url) {
    final uri = Uri.parse(url);
    return uri.host == 'localhost' || uri.host == '127.0.0.1'
        ? uri.replace(host: Uri.parse(baseUrl).host)
        : uri;
  }

  Future<bool> get isSignedIn async =>
      _shared != null ? _shared.session.isSignedIn : await store.read() != null;

  Future<void> signIn(String email, String password) async {
    if (_shared != null) return; // the app is already signed in
    final response = await _send(
      'POST',
      '/api/auth',
      body: {'action': 'login', 'email': email.trim(), 'password': password},
    );
    final body = _decode(response);
    final token = RegExp('$_cookie=([^;,\\s]+)')
        .firstMatch(response.headers['set-cookie'] ?? '')
        ?.group(1);
    if (token == null) {
      throw TrainingException(
        'Sign-in did not return a session.',
        status: response.statusCode,
      );
    }
    if (body['mustChangePassword'] == true) {
      throw TrainingException(
        'Change your temporary password on the website first.',
        status: 403,
      );
    }
    await store.write(token);
  }

  Future<void> signOut() async {
    if (_shared != null) return; // signing out of the app is done in the app
    try {
      await _send('POST', '/api/auth', body: {'action': 'logout'});
    } finally {
      await store.write(null);
    }
  }

  Future<TrainingDashboard> dashboard() async =>
      TrainingDashboard(await _lms('GET', 'learner/dashboard'));
  Future<void> enroll(String courseId) =>
      _lms('POST', 'learner/courses/$courseId/enroll', body: {});
  Future<CourseOutline> course(String courseId) async =>
      CourseOutline(await _lms('GET', 'learner/courses/$courseId'));
  Future<PlaySession> openSession(String segmentId) async => PlaySession(
    await _lms('POST', 'learner/segments/$segmentId/session', body: {}),
  );
  Future<PlayAnswer> heartbeat(String segmentId, Json beat) async => PlayAnswer(
    await _lms('POST', 'learner/segments/$segmentId/heartbeat', body: beat),
  );

  /// §8.5: registers this phone and returns the key it signs offline watch batches with.
  Future<String> registerOfflineDevice(String deviceId) async {
    final data = await _lms(
      'POST',
      'learner/offline-telemetry/devices',
      body: {'deviceId': deviceId},
    );
    return data['secret'] as String;
  }

  /// §8.5: sends one signed batch of offline watching; the server judges every stretch.
  Future<OfflineSyncReply> syncOffline({
    required String deviceId,
    required String batchId,
    required List<Json> entries,
    required String signature,
  }) async => OfflineSyncReply(
    await _lms(
      'POST',
      'learner/offline-telemetry/sync',
      body: {
        'deviceId': deviceId,
        'batchId': batchId,
        'entries': entries,
        'signature': signature,
      },
    ),
  );

  Future<QuizOverview> quiz(String quizId) async =>
      QuizOverview(await _lms('GET', 'learner/quizzes/$quizId'));

  Future<QuizPaper> startQuiz(String quizId) async => QuizPaper(
    await _lms('POST', 'learner/quizzes/$quizId/attempts', body: {}),
  );

  Future<void> saveQuizDraft(
    String quizId,
    String attemptId,
    Map<String, Json> answers,
  ) => _lms(
    'PUT',
    'learner/quizzes/$quizId/attempts/$attemptId/draft',
    body: _responses(answers),
  );

  Future<QuizResult> submitQuiz(
    String quizId,
    String attemptId,
    Map<String, Json> answers,
  ) async => QuizResult(
    await _lms(
      'POST',
      'learner/quizzes/$quizId/attempts/$attemptId/submit',
      body: _responses(answers),
    ),
  );

  /// Sends rewritten answers a trainer asked for.
  Future<void> reviseQuiz(
    String quizId,
    String attemptId,
    Map<String, Json> answers,
  ) => _lms(
    'POST',
    'learner/quizzes/$quizId/attempts/$attemptId/revise',
    body: _responses(answers),
  );

  Future<QuizAttachment> attachToAnswer(
    String quizId,
    String attemptId,
    String questionId,
    String filename,
    List<int> bytes,
  ) async {
    final shared = _shared;
    final path =
        'learner/quizzes/$quizId/attempts/$attemptId/questions/$questionId/attachment';
    final request =
        http.MultipartRequest(
            'POST',
            Uri.parse(
              shared != null ? '$baseUrl/$path' : '$baseUrl/api/lms/$path',
            ),
          )
          ..files.add(
            http.MultipartFile.fromBytes('file', bytes, filename: filename),
          );
    if (shared != null) {
      final access = shared.session.accessToken;
      if (access != null) request.headers['authorization'] = 'Bearer $access';
    } else {
      final token = await store.read();
      if (token != null) request.headers['cookie'] = '$_cookie=$token';
    }
    final http.Response response;
    try {
      response = await http.Response.fromStream(
        await _client.send(request).timeout(const Duration(seconds: 90)),
      );
    } on Exception {
      throw TrainingException('The file could not be sent. Try again.');
    }
    final added = (_decode(response)['data'] as Json)['attachment'] as Json;
    return (name: added['name'] as String, url: added['url'] as String);
  }

  Json _responses(Map<String, Json> answers) => {
    'responses': [
      for (final MapEntry(:key, :value) in answers.entries)
        {'questionId': key, 'response': value},
    ],
  };

  Future<void> logEvent(
    String segmentId,
    String playSessionId,
    String type, {
    double? positionSec,
  }) async {
    try {
      await _lms(
        'POST',
        'learner/segments/$segmentId/events',
        body: {
          'playSessionId': playSessionId,
          'type': type,
          'clientTs': DateTime.now().toUtc().toIso8601String(),
          'positionSec': ?positionSec,
        },
      );
    } on TrainingException {
      // the audit note is best effort; progress does not depend on it
    }
  }

  Future<Json> _lms(String method, String path, {Json? body}) async {
    final shared = _shared;
    if (shared != null) return _viaApi(shared, method, path, body);
    final response = await _send(method, '/api/lms/$path', body: body);
    if (response.statusCode == 401) await store.write(null);
    final data = _decode(response)['data'];
    return data is Json ? data : <String, dynamic>{};
  }

  /// The same call straight to the API with the app's access token (renewed by the client when it runs out).
  Future<Json> _viaApi(
    ApiClient api,
    String method,
    String path,
    Json? body,
  ) async {
    try {
      final data = switch (method) {
        'GET' => await api.get('/$path'),
        'POST' => await api.post('/$path', body: body ?? <String, dynamic>{}),
        'PUT' => await api.put('/$path', body: body ?? <String, dynamic>{}),
        _ => throw ArgumentError('Unsupported method $method'),
      };
      return data is Json ? data : <String, dynamic>{};
    } on ApiException catch (e) {
      throw TrainingException(
        e.isOffline
            ? 'Cannot reach the training service. Check your connection.'
            : e.message,
        status: e.status,
        code: e.code.isEmpty ? null : e.code,
      );
    }
  }

  Future<http.Response> _send(String method, String path, {Json? body}) async {
    final token = await store.read();
    final request = http.Request(method, Uri.parse('$baseUrl$path'))
      ..followRedirects = false
      ..headers['accept'] = 'application/json';
    if (token != null) request.headers['cookie'] = '$_cookie=$token';
    if (body != null) {
      request.headers['content-type'] = 'application/json';
      request.body = jsonEncode(body);
    }
    try {
      return await http.Response.fromStream(
        await _client.send(request).timeout(const Duration(seconds: 20)),
      );
    } on Exception {
      throw TrainingException(
        'Cannot reach the training service. Check your connection.',
      );
    }
  }

  Json _decode(http.Response response) {
    Json body = const {};
    try {
      final decoded = jsonDecode(utf8.decode(response.bodyBytes));
      if (decoded is Json) body = decoded;
    } on FormatException {
      // an error page instead of JSON: reported by status below
    }
    if (response.statusCode >= 200 && response.statusCode < 300) return body;
    final error = body['error'];
    throw TrainingException(
      (body['message'] ??
              (error is String ? error : null) ??
              'The training service is unavailable right now.')
          .toString(),
      status: response.statusCode,
      code: error is Json ? error['code'] as String? : null,
    );
  }
}
