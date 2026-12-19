import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:proshikhon/data/datasources/remote/api_client.dart';
import 'package:proshikhon/data/sync/sync_engine.dart';

class FakeApi implements RecordsApi {
  final List<List<RecordChange>> pushed = [];
  final List<String> calls = [];
  List<PullPage> pages = [];
  final List<String?> sinceSeen = [];
  ApiException? failWith;
  Completer<void>? hold;

  @override
  Future<PullPage> pull({String? since, int limit = 500}) async {
    sinceSeen.add(since);
    if (failWith != null) throw failWith!;
    return pages.isEmpty ? const PullPage([]) : pages.removeAt(0);
  }

  @override
  Future<PushResult> push(List<RecordChange> changes) async {
    if (hold != null) await hold!.future;
    if (failWith != null) throw failWith!;
    pushed.add(changes);
    return PushResult(applied: changes.length);
  }

  @override
  Future<void> call(String method, String path, Object? body) async {
    if (failWith != null) throw failWith!;
    calls.add('$method $path');
  }
}

RemoteRecord remote(
  String collection,
  String id,
  String updatedAt, {
  bool deleted = false,
}) => RemoteRecord(
  collection: collection,
  id: id,
  data: {'v': id},
  deleted: deleted,
  updatedAt: updatedAt,
);

void main() {
  late FakeApi api;
  late MemorySyncStore store;
  late SyncEngine engine;
  var clock = DateTime.utc(2026, 12, 15, 10);

  setUp(() {
    api = FakeApi();
    store = MemorySyncStore();
    clock = DateTime.utc(2026, 12, 15, 10);
    engine = SyncEngine(
      api: api,
      store: store,
      now: () => clock,
      retryAfter: const Duration(hours: 1),
    );
    engine.start('user-1');
  });

  tearDown(() => engine.stop());

  test('a change is sent to the server and leaves the outbox', () async {
    await engine.put('bookmark', 'c1', {'courseId': 'c1'});
    expect(await engine.flush(), isTrue);
    expect(api.pushed.single.single.key, 'bookmark/c1');
    expect(api.pushed.single.single.data, {'courseId': 'c1'});
    expect(engine.pendingCount, 0);
  });

  test('nothing is saved or sent when nobody is signed in', () async {
    engine.stop();
    await engine.put('bookmark', 'c1', {});
    expect(engine.pendingCount, 0);
    expect(api.pushed, isEmpty);
  });

  test('offline keeps the change, and a later flush sends it', () async {
    api.failWith = const ApiException(0, 'offline');
    await engine.put('bookmark', 'c1', {'n': 1});
    expect(await engine.flush(), isFalse);
    expect(engine.pendingCount, 1);
    api.failWith = null;
    expect(await engine.flush(), isTrue);
    expect(engine.pendingCount, 0);
    expect(api.pushed, hasLength(1));
  });

  test('the outbox survives a restart of the app', () async {
    api.failWith = const ApiException(0, 'offline');
    await engine.put('progress', 'c1', {'done': 3});
    engine.stop();
    api.failWith = null;
    final reopened = SyncEngine(api: api, store: store, now: () => clock)
      ..start('user-1');
    expect(reopened.pendingCount, 1);
    expect(await reopened.flush(), isTrue);
    expect(api.pushed.single.single.data, {'done': 3});
  });

  test('two changes to one item are sent as the newest one', () async {
    api.failWith = const ApiException(0, 'offline');
    await engine.put('activity', '2026-12-15', {'seconds': 10});
    clock = clock.add(const Duration(seconds: 5));
    await engine.put('activity', '2026-12-15', {'seconds': 25});
    expect(engine.pendingCount, 1);
    expect(await engine.flush(), isFalse); // still offline
    api.failWith = null;
    await engine.flush();
    expect(api.pushed.single.single.data, {'seconds': 25});
  });

  test(
    'a change made in the same millisecond still gets a later time',
    () async {
      api.failWith = const ApiException(0, 'offline');
      await engine.put('activity', 'd', {'seconds': 1});
      await engine.put('activity', 'd', {'seconds': 2});
      expect(await engine.flush(), isFalse); // still offline
      api.failWith = null;
      await engine.flush();
      final sent = api.pushed.single.single;
      expect(sent.data, {'seconds': 2});
      expect(sent.at.isAfter(clock), isTrue);
    },
  );

  test(
    'a change made while another is being sent is kept for the next round',
    () async {
      api.hold = Completer<void>();
      final first = engine.put('settings', 'app', {'theme': 'light'});
      await first;
      await Future<void>.delayed(Duration.zero);
      clock = clock.add(const Duration(seconds: 1));
      await engine.put('settings', 'app', {'theme': 'dark'});
      api.hold!.complete();
      api.hold = null;
      expect(await engine.flush(), isTrue);
      expect(api.pushed.last.single.data, {'theme': 'dark'});
      expect(engine.pendingCount, 0);
    },
  );

  test(
    'a batch the server will never accept is dropped, not retried forever',
    () async {
      api.failWith = const ApiException(400, 'bad');
      await engine.put('bookmark', 'c1', {});
      expect(await engine.flush(), isTrue);
      expect(engine.pendingCount, 0);
    },
  );

  test('a sign-in that has run out keeps the change for later', () async {
    api.failWith = const ApiException(401, 'expired');
    await engine.put('bookmark', 'c1', {});
    expect(await engine.flush(), isFalse);
    expect(engine.pendingCount, 1);
  });

  test('large outboxes go out in batches', () async {
    final small = SyncEngine(
      api: api,
      store: store,
      now: () => clock,
      batchSize: 3,
    )..start('user-2');
    api.failWith = const ApiException(0, 'offline');
    for (var i = 0; i < 7; i++) {
      await small.put('bookmark', 'c$i', {});
    }
    expect(await small.flush(), isFalse); // still offline
    api.failWith = null;
    await small.flush();
    expect(api.pushed.map((b) => b.length), [3, 3, 1]);
    small.stop();
  });

  test('each person has their own outbox', () async {
    api.failWith = const ApiException(0, 'offline');
    await engine.put('bookmark', 'mine', {});
    engine.stop();
    engine.start('user-2');
    expect(engine.pendingCount, 0);
    engine.stop();
    engine.start('user-1');
    expect(engine.pendingCount, 1);
  });

  group('loading from the server', () {
    test('applies every item and remembers where it stopped', () async {
      final seen = <String>[];
      engine.register('bookmark', (r, user) async {
        seen.add('$user:${r.id}:${r.deleted}');
        return true;
      });
      api.pages = [
        PullPage([
          remote('bookmark', 'a', '2026-12-15T10:00:00.100Z'),
          remote('bookmark', 'b', '2026-12-15T10:00:00.200Z', deleted: true),
        ]),
      ];
      var told = 0;
      engine.onChanged = () => told++;
      expect(await engine.pull(), 2);
      expect(seen, ['user-1:a:false', 'user-1:b:true']);
      expect(told, 1);
      await engine.pull();
      expect(api.sinceSeen, [null, '2026-12-15T10:00:00.200Z']);
    });

    test('follows the pages of a long list', () async {
      var applied = 0;
      engine.register('bookmark', (r, user) async => ++applied > 0);
      api.pages = [
        PullPage([
          remote('bookmark', 'a', '2026-12-15T10:00:00.100Z'),
        ], hasMore: true),
        PullPage([remote('bookmark', 'b', '2026-12-15T10:00:00.200Z')]),
      ];
      expect(await engine.pull(), 2);
      expect(api.sinceSeen, [null, '2026-12-15T10:00:00.100Z']);
    });

    test(
      'does not overwrite a change that is still waiting to be sent',
      () async {
        final seen = <String>[];
        engine.register('bookmark', (r, user) async {
          seen.add(r.id);
          return true;
        });
        api.failWith = const ApiException(0, 'offline');
        await engine.put('bookmark', 'a', {'mine': true});
        api.failWith = null;
        api.pages = [
          PullPage([
            remote('bookmark', 'a', '2026-12-15T10:00:00.100Z'),
            remote('bookmark', 'b', '2026-12-15T10:00:00.200Z'),
          ]),
        ];
        await engine.pull();
        expect(seen, ['b']);
      },
    );

    test('says nothing changed when the cache already had it', () async {
      engine.register('bookmark', (r, user) async => false);
      api.pages = [
        PullPage([remote('bookmark', 'a', '2026-12-15T10:00:00.100Z')]),
      ];
      var told = 0;
      engine.onChanged = () => told++;
      expect(await engine.pull(), 0);
      expect(told, 0);
    });

    test(
      'skips collections the app does not know, and survives one bad item',
      () async {
        engine.register('bookmark', (r, user) async {
          if (r.id == 'bad') throw StateError('cannot store');
          return true;
        });
        api.pages = [
          PullPage([
            remote('mystery', 'x', '2026-12-15T10:00:00.100Z'),
            remote('bookmark', 'bad', '2026-12-15T10:00:00.200Z'),
            remote('bookmark', 'good', '2026-12-15T10:00:00.300Z'),
          ]),
        ];
        expect(await engine.pull(), 1);
      },
    );

    test('lets the caller know the server cannot be reached', () async {
      api.failWith = const ApiException(0, 'offline');
      expect(engine.pull(), throwsA(isA<ApiException>()));
    });

    test('forgetting the mark loads everything again', () async {
      engine.register('bookmark', (r, user) async => true);
      api.pages = [
        PullPage([remote('bookmark', 'a', '2026-12-15T10:00:00.100Z')]),
      ];
      await engine.pull();
      await engine.forgetCursor();
      await engine.pull();
      expect(api.sinceSeen, [null, null]);
    });
  });

  group('calls to make later', () {
    test(
      'are made in order, and the same call queued twice is made once',
      () async {
        api.failWith = const ApiException(0, 'offline');
        await engine.call('POST', '/notifications/n1/read');
        await engine.call('POST', '/notifications/n2/read');
        await engine.call('POST', '/notifications/n1/read');
        expect(engine.pendingCount, 2);
        api.failWith = null;
        await engine.flush();
        expect(api.calls, [
          'POST /notifications/n2/read',
          'POST /notifications/n1/read',
        ]);
        expect(engine.pendingCount, 0);
      },
    );

    test('a call the server refuses for good is dropped', () async {
      api.failWith = const ApiException(404, 'gone');
      await engine.call('POST', '/notifications/zz/read');
      expect(await engine.flush(), isTrue);
      expect(engine.pendingCount, 0);
    });
  });
}
