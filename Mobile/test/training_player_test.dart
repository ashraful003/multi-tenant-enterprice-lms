import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:proshikhon/data/datasources/remote/training_api.dart';
import 'package:proshikhon/data/datasources/remote/training_models.dart';
import 'package:proshikhon/presentation/services/playback_reporter.dart';

class MemoryBeats implements BeatStore {
  final saved = <String, List<Json>>{};

  @override
  Future<List<Json>> read(String segmentId) async => saved[segmentId] ?? [];

  @override
  Future<void> write(String segmentId, List<Json> beats) async =>
      saved[segmentId] = beats;
}

class MemorySession implements SessionStore {
  String? token;

  @override
  Future<String?> read() async => token;

  @override
  Future<void> write(String? value) async => token = value;
}

PlayAnswer answer() => PlayAnswer({
  'status': 'in_progress',
  'maxWatchedSec': 0,
  'watchedRanges': [],
});

void main() {
  final sent = <Json>[];
  final beats = MemoryBeats();
  TrainingException? failWith;
  var elsewhere = 0;
  var backlog = 0;

  setUp(() {
    sent.clear();
    beats.saved.clear();
    failWith = null;
    elsewhere = 0;
    backlog = 0;
  });

  PlaybackReporter reporter() => PlaybackReporter(
    segmentId: 'seg',
    playSessionId: 'session',
    send: (_, beat) async {
      if (failWith != null) throw failWith!;
      sent.add(beat);
      return answer();
    },
    store: beats,
    onElsewhere: () => elsewhere++,
    onBacklog: () => backlog++,
    retryAfter: const Duration(hours: 1),
  );

  group('reporting', () {
    test(
      'sends what was played, in order, and starts a new stretch after a jump',
      () async {
        final r = reporter();
        for (var t = 0.0; t <= 3; t += 0.25) {
          r.track(t);
        }
        r.track(9); // a seek
        r.track(10);
        r.flush();
        await r.pump();
        expect(
          [for (final b in sent) (b['seq'], b['rangeStart'], b['rangeEnd'])],
          [(1, 0.0, 3.0), (2, 9.0, 10.0)],
        );
        r.close();
      },
    );

    test('a report that cannot be sent waits and keeps its number', () async {
      failWith = TrainingException('offline');
      final r = reporter()..track(0);
      r.track(1);
      r.flush();
      await r.pump();
      expect(beats.saved['seg']!.single['seq'], 1);

      failWith = null;
      await r.pump();
      expect(sent.single['seq'], 1);
      expect(beats.saved['seg'], isEmpty);
      r.close();
    });

    test(
      'asks for a pause before more waits than the server will credit',
      () async {
        failWith = TrainingException('offline');
        final r = reporter()..track(0);
        for (var t = 1.0; t <= 101; t++) {
          r.track(t);
        }
        r.flush();
        await r.pump();
        expect(backlog, greaterThan(0));
        r.close();
      },
    );

    test('stops when another player has taken over', () async {
      failWith = TrainingException(
        'elsewhere',
        status: 409,
        code: 'PLAYBACK_ACTIVE_ELSEWHERE',
      );
      final r = reporter()..track(0);
      r.track(1);
      r.flush();
      await r.pump();
      expect(elsewhere, 1);
      expect(beats.saved['seg'], isEmpty);
      r.close();
    });

    test(
      'an earlier visit is sent before a new session replaces its own',
      () async {
        beats.saved['seg'] = [
          {'seq': 4},
        ];
        await PlaybackReporter.sendKept('seg', (_, beat) async {
          sent.add(beat);
          return answer();
        }, beats);
        expect(sent.single['seq'], 4);
        expect(beats.saved['seg'], isEmpty);
      },
    );

    test('finds what has not counted', () {
      expect(coveredWithin([(0, 4), (6, 12)], 2, 6), 4);
      expect(firstGap([(0, 4), (6, 12)], 12), 4);
      expect(firstGap([(0, 12)], 12), isNull);
    });
  });

  group('server access', () {
    test(
      'keeps the session from sign-in, sends it, and forgets it when refused',
      () async {
        final session = MemorySession();
        final api = TrainingApi(
          store: session,
          baseUrl: 'http://10.0.2.2:3000',
          client: MockClient((request) async {
            if (request.url.path == '/api/auth') {
              return http.Response(
                '{"user":{}}',
                200,
                headers: {
                  'set-cookie': 'proshikhon_session=abc.def; Path=/; Expires=Mon, 21 Dec 2026 00:00:00 GMT; HttpOnly,proshikhon_role=learner; Path=/',
                },
              );
            }
            expect(request.headers['cookie'], 'proshikhon_session=abc.def');
            return http.Response(jsonEncode({'error': 'Please sign in.'}), 401);
          }),
        );
        await api.signIn('a@example.com', 'x');
        expect(session.token, 'abc.def');
        await expectLater(
          api.dashboard(),
          throwsA(
            isA<TrainingException>().having((e) => e.status, 'status', 401),
          ),
        );
        expect(session.token, isNull);
      },
    );

    test(
      'media links are reached at the address the app uses for the server',
      () {
        final api = TrainingApi(
          store: MemorySession(),
          baseUrl: 'http://10.0.2.2:3000',
        );
        expect(
          api
              .mediaUri('http://localhost:4000/api/v1/media/t/a.m3u8')
              .toString(),
          'http://10.0.2.2:4000/api/v1/media/t/a.m3u8',
        );
        expect(
          api.mediaUri('https://cdn.example.com/a.mp3').host,
          'cdn.example.com',
        );
      },
    );
  });
}
