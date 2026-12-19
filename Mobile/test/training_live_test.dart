/// Runs the app's own client and reporting logic against a running server. Skipped unless
/// --dart-define supplies LIVE_WEB_URL, a learner's LIVE_EMAIL and LIVE_PASSWORD, and two
/// courses that learner is enrolled in (LIVE_VIDEO_COURSE: one 12 s segment,
/// LIVE_SLIDE_COURSE: one narrated-pages segment, LIVE_QUIZ_COURSE: one 12 s segment with a
/// checkpoint quiz of a multiple-choice, a fill-in, an ordering and a written question,
/// LIVE_OFFLINE_COURSE: one 12 s segment, watched without a connection).
library;

import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:proshikhon/data/datasources/remote/quiz_models.dart';
import 'package:proshikhon/data/datasources/remote/training_api.dart';
import 'package:proshikhon/data/datasources/remote/training_models.dart';
import 'package:proshikhon/data/datasources/local/offline_watch_store.dart';
import 'package:proshikhon/presentation/services/offline_watch.dart';
import 'package:proshikhon/presentation/services/playback_reporter.dart';

import 'training_player_test.dart' show MemoryBeats, MemorySession;

const url = String.fromEnvironment('LIVE_WEB_URL');
const email = String.fromEnvironment('LIVE_EMAIL');
const password = String.fromEnvironment('LIVE_PASSWORD');
const videoCourse = String.fromEnvironment('LIVE_VIDEO_COURSE');
const slideCourse = String.fromEnvironment('LIVE_SLIDE_COURSE');
const quizCourse = String.fromEnvironment('LIVE_QUIZ_COURSE');
const offlineCourse = String.fromEnvironment('LIVE_OFFLINE_COURSE');

// a one-pixel PNG, the smallest picture the server will accept as an attachment
final pixel = base64Decode(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWQz9wAAAABJRU5ErkJggg==',
);

/// Moves a playhead from [from] to [to] in real time, the way the player does.
Future<void> play(PlaybackReporter reporter, double from, double to) async {
  var ticks = 0;
  for (var t = from; t < to; t += 0.25) {
    reporter.track(t);
    await Future<void>.delayed(const Duration(milliseconds: 250));
    if (++ticks % 8 == 0) reporter.flush();
  }
  reporter.track(to);
  reporter.flush();
  await reporter.pump();
}

void main() {
  test(
    'a learner takes a checkpoint quiz with a written answer on the phone client',
    () async {
      final api = TrainingApi(store: MemorySession(), baseUrl: url);
      await api.signIn(email, password);

      final segment = (await api.course(quizCourse))
          .modules
          .first
          .segments
          .first;
      final session = await api.openSession(segment.id);
      final quizId = session.quizId!;

      // the quiz stays shut until the segment has been watched
      await expectLater(
        api.startQuiz(quizId),
        throwsA(
          isA<TrainingException>().having(
            (e) => e.code,
            'code',
            'MEDIA_NOT_COMPLETE',
          ),
        ),
      );
      PlayAnswer? last;
      final reporter = PlaybackReporter(
        segmentId: session.segmentId,
        playSessionId: session.playSessionId,
        send: api.heartbeat,
        store: MemoryBeats(),
        onAnswer: (a) => last = a,
        onElsewhere: () {},
      );
      await play(reporter, 0, session.durationSec);
      reporter.close();
      expect(last!.status, 'media_complete');

      final overview = await api.quiz(quizId);
      expect(overview.canStart, isTrue);
      expect(overview.hasWritten, isTrue);
      final paper = await api.startQuiz(quizId);
      expect(paper.questions, hasLength(4));
      // nothing that would give an answer away comes with the paper
      expect(
        paper.questions.any(
          (q) => q.json.keys.any(
            (k) => RegExp('correct|accepted|answerKey').hasMatch(k),
          ),
        ),
        isFalse,
      );

      final answers = <String, Json>{};
      String? writtenId;
      for (final q in paper.questions) {
        String idOf(List<Choice> list, String text) =>
            list.firstWhere((c) => c.text == text).id;
        answers[q.id] = switch (q.type) {
          'mcq_single' => {'optionId': idOf(q.options, 'CO2')},
          'fill_in_blank' => {
            'blanks': [
              {'index': 1, 'value': 'Alarm'},
            ],
          },
          'matching_ordering' => {
            'orderedIds': [
              for (final t in ['Alarm', 'Evacuate', 'Assemble'])
                idOf(q.items, t),
            ],
          },
          _ => {
            'text': 'I leave by the north stairs and wait at the car park.',
          },
        };
        if (q.type == 'written_descriptive') writtenId = q.id;
      }
      await api.saveQuizDraft(quizId, paper.attemptId, answers);
      final attachment = await api.attachToAnswer(
        quizId,
        paper.attemptId,
        writtenId!,
        'route.png',
        pixel,
      );
      expect((await http.get(Uri.parse(attachment.url))).statusCode, 200);

      // handing in marks the machine-marked questions and queues the written one
      final result = await api.submitQuiz(quizId, paper.attemptId, answers);
      expect(result.waiting, isTrue);
      expect(result.segmentStatus, 'completed_pending_final_review');
      final written = result.items.firstWhere(
        (i) => i.question.type == 'written_descriptive',
      );
      expect(written.gradingStatus, 'pending');
      expect(written.attachment, isNotNull);

      // the learner may carry on, but cannot start another attempt while marking is pending
      final after = await api.quiz(quizId);
      expect(after.canStart, isFalse);
      expect(after.lastResult!.waiting, isTrue);
      await api.signOut();
    },
    skip: url.isEmpty ? 'set LIVE_WEB_URL to run against a server' : false,
    timeout: const Timeout(Duration(minutes: 3)),
  );

  test(
    'a learner watches a video and narrated pages on the phone client',
    () async {
      final session = MemorySession();
      final api = TrainingApi(store: session, baseUrl: url);
      await api.signIn(email, password);

      final dashboard = await api.dashboard();
      final mine = [
        ...dashboard.assigned,
        ...dashboard.electives,
      ].map((c) => c.courseId);
      expect(mine, containsAll([videoCourse, slideCourse]));

      final beats = MemoryBeats();
      var elsewhere = false;
      PlayAnswer? last;
      PlaybackReporter reporter(PlaySession s) => PlaybackReporter(
        segmentId: s.segmentId,
        playSessionId: s.playSessionId,
        send: api.heartbeat,
        store: beats,
        onAnswer: (a) => last = a,
        onElsewhere: () => elsewhere = true,
      );

      // video
      final segment = (await api.course(videoCourse))
          .modules
          .first
          .segments
          .first;
      expect(segment.locked, isFalse);
      final video = await api.openSession(segment.id);
      expect((await http.get(api.mediaUri(video.hlsUrl))).statusCode, 200);
      final r = reporter(video);
      r.track(0);
      r.track(1.4);
      for (var t = 2.8; t <= 12; t += 1.4) {
        r.track(t); // claiming the whole video at once
      }
      r.flush();
      await r.pump();
      expect(last!.notCounted, isTrue);
      await play(r, last!.maxWatchedSec, video.durationSec);
      expect(last!.status, 'completed');

      // another player takes over: this one is told
      await api.openSession(segment.id);
      r.restart(0);
      r.track(1);
      r.flush();
      await r.pump();
      expect(elsewhere, isTrue);
      r.close();

      // narrated pages
      final pages = (await api.course(slideCourse))
          .modules
          .first
          .segments
          .first;
      final slides = await api.openSession(pages.id);
      expect(slides.isVideo, isFalse);
      final s = reporter(slides);
      for (final slide in slides.slides) {
        expect((await http.get(api.mediaUri(slide.audioUrl))).statusCode, 200);
        s
          ..restart(slide.offsetSec)
          ..setPage(slide.page, scrolledToEnd: true);
        await play(s, slide.offsetSec, slide.offsetSec + slide.spanSec);
        expect(last!.completePages, contains(slide.page));
      }
      expect(last!.status, 'completed');
      s.close();

      await api.signOut();
      expect(await api.isSignedIn, isFalse);
      await expectLater(
        api.dashboard(),
        throwsA(
          isA<TrainingException>().having((e) => e.status, 'status', 401),
        ),
      );
    },
    skip: url.isEmpty ? 'set LIVE_WEB_URL to run against a server' : false,
    timeout: const Timeout(Duration(minutes: 4)),
  );

  test(
    'a learner watches offline and the server credits only what the clock allows',
    () async {
      final api = TrainingApi(store: MemorySession(), baseUrl: url);
      await api.signIn(email, password);
      final segment = (await api.course(offlineCourse))
          .modules
          .first
          .segments
          .first;

      final store = MemoryOfflineWatchStore();
      final sync = OfflineSync(store: store, api: api);
      // the phone is given its signing key while it still has a connection
      final deviceId = 'phone-live-${DateTime.now().millisecondsSinceEpoch}';
      await store.saveDevice(
        OfflineDevice(deviceId, await api.registerOfflineDevice(deviceId)),
      );

      // a doctored recording: all 12 s of video claimed in one second of device time
      await store.add(
        OfflineStretch(
          segmentId: segment.id,
          session: 'tampered',
          seq: await store.nextSeq(),
          startMs: 0,
          endMs: 12000,
          rateMilli: 1000,
          monoStartMs: 0,
          monoEndMs: 1000,
        ),
      );
      final refused = await sync.flush();
      expect(refused.error, isNull);
      expect(refused.accepted, 0);
      expect(refused.rejected, 1);
      expect(refused.creditedSec, 0);
      expect(
        (await api.course(offlineCourse)).modules.first.segments.first.status,
        isNot('completed'),
      );

      // an honest one: really played for 12 s with no connection, written down on the way
      final recorder = OfflineRecorder(store: store, segmentId: segment.id);
      for (var t = 0.0; t < 12; t += 0.25) {
        recorder.track(t);
        await Future<void>.delayed(const Duration(milliseconds: 250));
      }
      recorder.track(12);
      await recorder.close();
      expect(await store.pendingCount(), greaterThan(1));

      final report = await sync.flush();
      expect(report.error, isNull);
      expect(report.rejected, 0);
      expect(report.accepted, greaterThan(1));
      expect(report.creditedSec, closeTo(12, 0.6));
      expect(await store.pendingCount(), 0);
      expect(
        (await api.course(offlineCourse)).modules.first.segments.first.status,
        'completed',
      );

      // nothing left to send, so nothing is sent
      expect((await sync.flush()).batches, 0);
      await api.signOut();
    },
    skip: url.isEmpty || offlineCourse.isEmpty
        ? 'set LIVE_WEB_URL and LIVE_OFFLINE_COURSE to run against a server'
        : false,
    timeout: const Timeout(Duration(minutes: 2)),
  );
}
