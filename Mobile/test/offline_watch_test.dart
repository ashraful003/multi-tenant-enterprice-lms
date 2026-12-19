import 'package:flutter_test/flutter_test.dart';
import 'package:proshikhon/data/datasources/local/offline_watch_store.dart';
import 'package:proshikhon/data/datasources/remote/training_api.dart';
import 'package:proshikhon/data/datasources/remote/training_models.dart';
import 'package:proshikhon/presentation/services/offline_watch.dart';

const segment = '11111111-1111-4111-8111-111111111111';

/// A monotonic clock the test moves by hand.
class FakeClock implements Stopwatch {
  int ms = 0;

  void advance(int seconds) => ms += seconds * 1000;

  @override
  int get elapsedMilliseconds => ms;

  @override
  dynamic noSuchMethod(Invocation invocation) => null;
}

class NoSession implements SessionStore {
  @override
  Future<String?> read() async => null;

  @override
  Future<void> write(String? token) async {}
}

/// An API that records what it is sent and answers from a script.
class FakeApi extends TrainingApi {
  FakeApi() : super(store: NoSession());

  final registered = <String>[];
  final sent = <Json>[];
  final failures = <TrainingException>[];
  var secret = 'k1';

  @override
  Future<String> registerOfflineDevice(String deviceId) async {
    registered.add(deviceId);
    return secret;
  }

  @override
  Future<OfflineSyncReply> syncOffline({
    required String deviceId,
    required String batchId,
    required List<Json> entries,
    required String signature,
  }) async {
    sent.add({
      'deviceId': deviceId,
      'batchId': batchId,
      'entries': entries,
      'signature': signature,
    });
    if (failures.isNotEmpty) throw failures.removeAt(0);
    return OfflineSyncReply({
      'accepted': entries.length,
      'rejected': <Json>[],
      'creditedSec': entries.length * 10.0,
    });
  }
}

OfflineStretch stretch(int seq, int from, int to, {String session = 's1'}) =>
    OfflineStretch(
      segmentId: segment,
      session: session,
      seq: seq,
      startMs: from * 1000,
      endMs: to * 1000,
      rateMilli: 1000,
      monoStartMs: from * 1000,
      monoEndMs: to * 1000,
    );

/// The stretches that were sent, read back from the request.
List<OfflineStretch> parse(Json sent) => [
  for (final e in sent['entries'] as List)
    OfflineStretch(
      segmentId: (e as Json)['segmentId'] as String,
      session: e['session'] as String,
      seq: e['seq'] as int,
      startMs: e['startMs'] as int,
      endMs: e['endMs'] as int,
      rateMilli: e['rateMilli'] as int,
      monoStartMs: e['monoStartMs'] as int,
      monoEndMs: e['monoEndMs'] as int,
      slidePage: e['slidePage'] as int?,
      scrolledToEnd: e['scrolledToEnd'] as bool? ?? false,
    ),
];

int count(Json sent) => (sent['entries'] as List).length;

void main() {
  group('signing', () {
    final entries = [
      stretch(1, 0, 10),
      const OfflineStretch(
        segmentId: segment,
        session: 's1',
        seq: 2,
        startMs: 10000,
        endMs: 12500,
        rateMilli: 1250,
        monoStartMs: 10500,
        monoEndMs: 12500,
        slidePage: 3,
        scrolledToEnd: true,
      ),
    ];
    const batch = '5f0f9b3e-7c0a-4a5b-9d62-0a8b6e5f0c11';

    test('signs the same text as the server', () {
      expect(
        canonicalBatch('device-1', batch, entries),
        'v1\ndevice-1\n$batch\n'
        '$segment|s1|1|0|10000|1000|0|10000|0|0\n'
        '$segment|s1|2|10000|12500|1250|10500|12500|3|1',
      );
    });

    test('produces the signature the server computes (checked in Node)', () {
      expect(
        signBatch('a' * 64, 'device-1', batch, entries),
        '5ba4eb5887b715d5a8811cb55a2134263168f55ae25daa74c151b165ba4b8084',
      );
    });

    test('changes when anything signed changes', () {
      final base = signBatch('a' * 64, 'device-1', batch, entries);
      expect(signBatch('b' * 64, 'device-1', batch, entries), isNot(base));
      expect(signBatch('a' * 64, 'device-2', batch, entries), isNot(base));
      expect(
        signBatch('a' * 64, 'device-1', batch, [entries.first]),
        isNot(base),
      );
      expect(
        signBatch('a' * 64, 'device-1', batch, [
          stretch(1, 0, 11),
          entries.last,
        ]),
        isNot(base),
      );
    });

    test('sends exactly the fields the server expects', () {
      expect(stretch(4, 0, 10).toJson(), {
        'segmentId': segment,
        'session': 's1',
        'seq': 4,
        'startMs': 0,
        'endMs': 10000,
        'rateMilli': 1000,
        'monoStartMs': 0,
        'monoEndMs': 10000,
      });
      expect(entries.last.toJson()['slidePage'], 3);
      expect(entries.last.toJson()['scrolledToEnd'], true);
    });
  });

  group('recording', () {
    late FakeClock clock;
    late MemoryOfflineWatchStore store;
    late OfflineRecorder recorder;

    setUp(() {
      clock = FakeClock();
      store = MemoryOfflineWatchStore();
      recorder = OfflineRecorder(
        store: store,
        segmentId: segment,
        clock: clock,
        session: 'run-1',
      );
    });

    Future<List<OfflineStretch>> stored() async {
      await recorder.close();
      final batch = await store.nextBatch(100, () => 'b');
      return batch?.stretches ?? [];
    }

    test('writes ten-second stretches while playing, in order', () async {
      for (var second = 0; second <= 25; second++) {
        recorder.track(second.toDouble());
        clock.advance(1);
      }
      final list = await stored();
      expect(
        [for (final s in list) (s.seq, s.startMs, s.endMs)],
        [(1, 0, 10000), (2, 10000, 20000), (3, 20000, 25000)],
      );
      // each stretch carries the clock reading at its own start and end
      expect([for (final s in list) s.monoStartMs], [0, 10000, 20000]);
      expect(
        list.every((s) => s.rateMilli == 1000 && s.session == 'run-1'),
        true,
      );
    });

    test('a seek closes the stretch and starts another', () async {
      for (var s = 0; s <= 4; s++) {
        recorder.track(s.toDouble());
        clock.advance(1);
      }
      recorder.track(60); // the learner jumps
      clock.advance(1);
      recorder.track(61);
      final list = await stored();
      expect(
        [for (final s in list) (s.startMs, s.endMs)],
        [(0, 4000), (60000, 61000)],
      );
    });

    test('never claims more video than the clock allows', () async {
      // the playhead moved 5 s while 3 s passed on the monotonic clock
      recorder.track(0);
      clock.advance(1);
      recorder.track(1.5);
      clock.advance(1);
      recorder.track(3.0);
      clock.advance(1);
      recorder.track(4.5);
      recorder.track(5.0);
      final list = await stored();
      expect(list.length, 1);
      final one = list.single;
      expect(
        one.endMs - one.startMs,
        lessThanOrEqualTo(one.monoEndMs - one.monoStartMs),
      );
    });

    test('keeps the playback rate and the page that was open', () async {
      // at 1.25x the playhead moves 1.25 s for every second on the clock
      for (var tick = 0; tick <= 4; tick++) {
        recorder.track(tick * 1.25, rate: 1.25, slidePage: 2);
        clock.advance(1);
      }
      recorder.track(5.0, rate: 1.25, slidePage: 2, scrolledToEnd: true);
      final one = (await stored()).single;
      expect(one.rateMilli, 1250);
      expect(one.slidePage, 2);
      expect(one.scrolledToEnd, true);
      expect(
        one.endMs - one.startMs,
        lessThanOrEqualTo(((one.monoEndMs - one.monoStartMs) * 1.25).floor()),
      );
    });

    test('writes nothing when nothing was played', () async {
      recorder.track(5);
      expect(await stored(), isEmpty);
    });

    test('a new recorder (the app restarted) is a new session', () async {
      recorder.track(0);
      clock.advance(3);
      recorder.track(3);
      await recorder.close();
      final again = OfflineRecorder(
        store: store,
        segmentId: segment,
        clock: FakeClock(),
      );
      expect(again.session, isNot('run-1'));
      expect(again.session.length, 36);
    });
  });

  group('sending', () {
    late FakeApi api;
    late MemoryOfflineWatchStore store;
    var ids = 0;

    OfflineSync sync({int maxBatch = 200}) => OfflineSync(
      store: store,
      api: api,
      maxBatch: maxBatch,
      newId: () => 'batch-${++ids}',
      newDeviceId: () => 'phone-test',
    );

    setUp(() async {
      api = FakeApi();
      store = MemoryOfflineWatchStore();
      ids = 0;
      for (var i = 0; i < 5; i++) {
        await store.add(stretch(await store.nextSeq(), i * 10, i * 10 + 10));
      }
    });

    test('registers the phone once and signs what it sends', () async {
      final report = await sync().flush();
      expect(api.registered, ['phone-test']);
      expect(api.sent.length, 1);
      final sent = api.sent.single;
      expect(sent['deviceId'], 'phone-test');
      expect(count(sent), 5);
      expect(
        sent['signature'],
        signBatch('k1', 'phone-test', 'batch-1', parse(sent)),
      );
      expect(report.batches, 1);
      expect(report.accepted, 5);
      expect(report.error, isNull);
      expect(await store.pendingCount(), 0);

      await sync().flush();
      expect(
        api.registered.length,
        1,
        reason: 'the key is kept, not asked for again',
      );
    });

    test('asks for nothing when there is nothing to send', () async {
      await sync().flush();
      api.sent.clear();
      api.registered.clear();
      final report = await sync().flush();
      expect(report.batches, 0);
      expect(api.sent, isEmpty);
      expect(api.registered, isEmpty);
    });

    test('splits a long recording into batches', () async {
      final report = await sync(maxBatch: 2).flush();
      expect(api.sent.map(count), [2, 2, 1]);
      expect(report.batches, 3);
      expect(await store.pendingCount(), 0);
    });

    test(
      'a lost connection keeps the batch; the retry reuses its id',
      () async {
        api.failures.add(
          TrainingException('Cannot reach the training service.'),
        );
        final first = await sync().flush();
        expect(first.error, isNotNull);
        expect(first.batches, 0);
        expect(await store.pendingCount(), 5);

        final second = await sync().flush();
        expect(second.error, isNull);
        expect(api.sent.map((b) => b['batchId']).toSet(), {'batch-1'});
        expect(api.sent.first['entries'], api.sent.last['entries']);
        expect(await store.pendingCount(), 0);
      },
    );

    test('stretches recorded after a failed send go in a later batch', () async {
      api.failures.add(TrainingException('offline'));
      await sync().flush();
      await store.add(stretch(await store.nextSeq(), 50, 60));
      await sync().flush();
      // the failed batch is sent again unchanged, then the new stretch follows
      expect(api.sent.map(count), [5, 5, 1]);
      expect(api.sent.map((b) => b['batchId']).toList(), [
        'batch-1',
        'batch-1',
        'batch-2',
      ]);
      expect(await store.pendingCount(), 0);
    });

    test('being signed out loses nothing', () async {
      api.failures.add(TrainingException('Please sign in.', status: 401));
      final report = await sync().flush();
      expect(report.error, 'Please sign in.');
      expect(await store.pendingCount(), 5);
    });

    test('a forgotten phone registers again, once, and is re-signed', () async {
      await sync().flush();
      await store.add(stretch(await store.nextSeq(), 60, 70));
      api.failures.add(
        TrainingException(
          'unknown',
          status: 404,
          code: 'OFFLINE_DEVICE_UNKNOWN',
        ),
      );
      api.secret = 'k2';
      final report = await sync().flush();
      expect(report.error, isNull);
      expect(api.registered.length, 2);
      expect((await store.device())!.secret, 'k2');
      expect(
        api.sent.last['signature'],
        signBatch('k2', 'phone-test', 'batch-2', parse(api.sent.last)),
      );
      expect(await store.pendingCount(), 0);
    });

    test('keeps the data if the key is refused again straight after', () async {
      await sync().flush();
      await store.add(stretch(await store.nextSeq(), 60, 70));
      for (var i = 0; i < 2; i++) {
        api.failures.add(
          TrainingException(
            'bad',
            status: 401,
            code: 'OFFLINE_SIGNATURE_INVALID',
          ),
        );
      }
      final report = await sync().flush();
      expect(report.error, isNotNull);
      expect(await store.pendingCount(), 1);
    });

    test('a batch the server calls malformed is dropped', () async {
      api.failures.add(TrainingException('invalid', status: 400));
      final report = await sync(maxBatch: 3).flush();
      expect(report.dropped, 1);
      expect(report.batches, 1, reason: 'the batch behind it still goes');
      expect(await store.pendingCount(), 0);
    });

    test('two calls at once share one send', () async {
      final s = sync();
      final results = await Future.wait([s.flush(), s.flush()]);
      expect(api.sent.length, 1);
      expect(identical(results[0], results[1]), true);
    });
  });
}
