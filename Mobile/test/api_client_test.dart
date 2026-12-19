import 'dart:async';
import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:proshikhon/core/errors/error_handler.dart';
import 'package:proshikhon/core/errors/failures.dart';
import 'package:proshikhon/data/datasources/remote/api_client.dart';
import 'package:proshikhon/data/datasources/remote/auth_session.dart';
import 'package:proshikhon/data/datasources/remote/training_api.dart';

http.Response json(int status, Object body) => http.Response(
  jsonEncode(body),
  status,
  headers: {'content-type': 'application/json'},
);

Map<String, dynamic> ok(Object data) => {'success': true, 'data': data};

Future<AuthSession> signedIn({
  String access = 'a1',
  String refresh = 'r1',
}) async {
  final session = AuthSession(MemoryTokenStore());
  await session.save(access: access, refresh: refresh);
  return session;
}

void main() {
  group('the API client', () {
    test('sends the access token and unwraps the data', () async {
      String? seen;
      final client = ApiClient(
        baseUrl: 'http://api.test/api/v1/',
        session: await signedIn(),
        client: MockClient((req) async {
          seen = req.headers['Authorization'];
          expect(
            req.url.toString(),
            'http://api.test/api/v1/me/records?limit=5',
          );
          return json(200, ok({'records': []}));
        }),
      );
      final data = await client.get('/me/records', queryParams: {'limit': '5'});
      expect(data, {'records': []});
      expect(seen, 'Bearer a1');
    });

    test(
      'does not send the token on calls that are made before signing in',
      () async {
        String? seen = 'unset';
        final client = ApiClient(
          baseUrl: 'http://api.test/api/v1',
          session: await signedIn(),
          client: MockClient((req) async {
            seen = req.headers['Authorization'];
            return json(200, ok({}));
          }),
        );
        await client.post('/auth/login', body: {'email': 'a'}, auth: false);
        expect(seen, isNull);
      },
    );

    test(
      'renews an expired token once, even when several calls run out together',
      () async {
        final session = await signedIn();
        var refreshes = 0;
        final client = ApiClient(
          baseUrl: 'http://api.test/api/v1',
          session: session,
          client: MockClient((req) async {
            if (req.url.path.endsWith('/auth/refresh')) {
              refreshes++;
              expect(jsonDecode(req.body), {'refreshToken': 'r1'});
              await Future<void>.delayed(const Duration(milliseconds: 20));
              return json(200, ok({'accessToken': 'a2', 'refreshToken': 'r2'}));
            }
            return req.headers['Authorization'] == 'Bearer a2'
                ? json(200, ok({'path': req.url.path}))
                : json(401, {
                    'success': false,
                    'message': 'Invalid or expired authentication token',
                  });
          }),
        );
        final results = await Future.wait([
          client.get('/one'),
          client.get('/two'),
          client.get('/three'),
        ]);
        expect(results.map((r) => (r as Map)['path']), [
          '/api/v1/one',
          '/api/v1/two',
          '/api/v1/three',
        ]);
        expect(refreshes, 1);
        expect(session.accessToken, 'a2');
        expect(session.refreshToken, 'r2');
      },
    );

    test(
      'ends the sign-in and says so when the server refuses the refresh token',
      () async {
        final session = await signedIn();
        var told = 0;
        final client = ApiClient(
          baseUrl: 'http://api.test/api/v1',
          session: session,
          client: MockClient(
            (req) async => json(401, {'success': false, 'message': 'no'}),
          ),
        )..onSessionExpired = () async => told++;
        await expectLater(
          client.get('/me/records'),
          throwsA(isA<ApiException>()),
        );
        expect(session.isSignedIn, isFalse);
        expect(told, 1);
      },
    );

    test('keeps the sign-in when the refresh fails only because there is no connection', () async {
      final session = await signedIn();
      final client = ApiClient(
        baseUrl: 'http://api.test/api/v1',
        session: session,
        client: MockClient((req) async {
          if (req.url.path.endsWith('/auth/refresh')) {
            throw http.ClientException('no route');
          }
          return json(401, {'success': false, 'message': 'expired'});
        }),
      );
      await expectLater(client.get('/x'), throwsA(isA<ApiException>()));
      expect(session.isSignedIn, isTrue);
    });

    test('reports a server that cannot be reached as offline', () async {
      final client = ApiClient(
        baseUrl: 'http://api.test/api/v1',
        client: MockClient(
          (req) async => throw http.ClientException('refused'),
        ),
      );
      await expectLater(
        client.get('/courses', auth: false),
        throwsA(
          isA<ApiException>().having((e) => e.isOffline, 'offline', true),
        ),
      );
    });

    test('says which field was wrong when the server rejects a form', () async {
      final client = ApiClient(
        baseUrl: 'http://api.test/api/v1',
        client: MockClient(
          (req) async => json(400, {
            'success': false,
            'message': 'Validation failed for request input',
            'error': {
              'code': 'VALIDATION_ERROR',
              'details': [
                {
                  'field': 'password',
                  'message': 'Password must be at least 8 characters',
                },
                {
                  'field': 'password',
                  'message': 'Password must contain at least one number',
                },
              ],
            },
          }),
        ),
      );
      await expectLater(
        client.post('/auth/register', body: {}, auth: false),
        throwsA(
          isA<ApiException>()
              .having((e) => e.status, 'status', 400)
              .having((e) => e.code, 'code', 'VALIDATION_ERROR')
              .having(
                (e) => e.message,
                'message',
                contains('at least 8 characters'),
              ),
        ),
      );
    });

    test('a timeout is reported as offline', () async {
      final client = ApiClient(
        baseUrl: 'http://api.test/api/v1',
        timeout: const Duration(milliseconds: 20),
        client: MockClient((req) => Completer<http.Response>().future),
      );
      await expectLater(
        client.get('/slow', auth: false),
        throwsA(
          isA<ApiException>().having((e) => e.isOffline, 'offline', true),
        ),
      );
    });
  });

  group('server errors on screens', () {
    test('become the failures the app already shows', () async {
      Future<Object> failure(ApiException e) async {
        try {
          await guardApi<void>(() async => throw e);
        } on Failure catch (f) {
          return f;
        }
        throw StateError('no failure');
      }

      expect(
        await failure(const ApiException(0, 'offline')),
        isA<NetworkFailure>(),
      );
      expect(await failure(const ApiException(401, 'x')), isA<AuthFailure>());
      expect(
        await failure(const ApiException(409, 'taken')),
        isA<ValidationFailure>(),
      );
      expect(
        await failure(const ApiException(404, 'none')),
        isA<NotFoundFailure>(),
      );
      expect(
        await failure(const ApiException(500, 'boom')),
        isA<UnexpectedFailure>(),
      );
      final wrong = await failure(const ApiException(401, 'x'));
      expect((wrong as AuthFailure).message, contains('session'));
      try {
        await guardApi<void>(
          () async => throw const ApiException(401, 'x'),
          wrongLogin: 'Incorrect.',
        );
      } on AuthFailure catch (f) {
        expect(f.message, 'Incorrect.');
      }
    });
  });

  group('company training with the app sign-in', () {
    test('goes straight to the API with the app token, and needs no second sign-in', () async {
      final seen = <String>[];
      final api = ApiClient(
        baseUrl: 'http://api.test/api/v1',
        session: await signedIn(),
        client: MockClient((req) async {
          seen.add(
            '${req.method} ${req.url.path} ${req.headers['Authorization']}',
          );
          return json(200, ok({'courses': [], 'goalMinutes': 30}));
        }),
      );
      final training = TrainingApi.shared(api);
      expect(training.usesAppSignIn, isTrue);
      expect(await training.isSignedIn, isTrue);
      await training.dashboard();
      await training.enroll('course-1');
      await training.signIn('ignored@example.com', 'ignored'); // nothing to do
      await training.signOut(); // never signs the app out
      expect(api.session.isSignedIn, isTrue);
      expect(seen, [
        'GET /api/v1/learner/dashboard Bearer a1',
        'POST /api/v1/learner/courses/course-1/enroll Bearer a1',
      ]);
    });

    test(
      'says when the app is not signed in, and shows server errors as they are',
      () async {
        final api = ApiClient(
          baseUrl: 'http://api.test/api/v1',
          client: MockClient(
            (req) async => json(403, {
              'success': false,
              'message': 'Join an organization first',
              'error': {'code': 'TENANT_REQUIRED'},
            }),
          ),
        );
        final training = TrainingApi.shared(api);
        expect(await training.isSignedIn, isFalse);
        await expectLater(
          training.dashboard(),
          throwsA(
            isA<TrainingException>()
                .having((e) => e.status, 'status', 403)
                .having((e) => e.code, 'code', 'TENANT_REQUIRED'),
          ),
        );
      },
    );
  });
}
