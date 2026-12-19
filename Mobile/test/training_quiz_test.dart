import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:proshikhon/data/datasources/remote/quiz_models.dart';
import 'package:proshikhon/data/datasources/remote/training_models.dart';
import 'package:proshikhon/presentation/screens/training/widgets/quiz_question.dart';

const choices = [
  {'id': 'a', 'text': 'Water'},
  {'id': 'b', 'text': 'CO2'},
  {'id': 'c', 'text': 'Foam'},
];

Json question(String type, Json extra) => {
  'id': 'q1',
  'type': type,
  'prompt': 'Prompt',
  'points': 2,
  ...extra,
};

/// Shows one question and hands back what the learner has answered so far.
Future<ValueNotifier<Json>> pumpField(
  WidgetTester tester,
  Json json, {
  Json initial = const {},
  bool editable = true,
}) async {
  final answer = ValueNotifier<Json>(initial);
  await tester.pumpWidget(
    MaterialApp(
      home: Scaffold(
        body: SingleChildScrollView(
          child: ValueListenableBuilder<Json>(
            valueListenable: answer,
            builder: (_, value, _) => QuizQuestionField(
              question: QuizQuestion(json),
              number: 1,
              answer: value,
              onChanged: editable ? (v) => answer.value = v : null,
            ),
          ),
        ),
      ),
    ),
  );
  return answer;
}

void main() {
  group('the seven question types', () {
    testWidgets('multiple choice, one answer', (tester) async {
      final answer = await pumpField(
        tester,
        question('mcq_single', {'options': choices}),
      );
      await tester.tap(find.text('CO2'));
      await tester.pump();
      expect(answer.value, {'optionId': 'b'});
    });

    testWidgets('multiple choice, several answers add and remove', (
      tester,
    ) async {
      final answer = await pumpField(
        tester,
        question('mcq_multi', {'options': choices}),
      );
      await tester.tap(find.text('Water'));
      await tester.pump();
      await tester.tap(find.text('Foam'));
      await tester.pump();
      expect(answer.value['optionIds'], unorderedEquals(['a', 'c']));
      await tester.tap(find.text('Water'));
      await tester.pump();
      expect(answer.value['optionIds'], ['c']);
    });

    testWidgets('true or false', (tester) async {
      final answer = await pumpField(tester, question('true_false', {}));
      await tester.tap(find.text('False'));
      await tester.pump();
      expect(answer.value, {'value': false});
    });

    testWidgets('short answer', (tester) async {
      final answer = await pumpField(tester, question('short_answer', {}));
      await tester.enterText(find.byType(TextFormField), 'fire door');
      expect(answer.value, {'text': 'fire door'});
    });

    testWidgets('fill in the blanks: typed and chosen', (tester) async {
      final answer = await pumpField(
        tester,
        question('fill_in_blank', {
          'prompt': 'Raise the {{1}} then take the {{2}}.',
          'blanks': [
            {'index': 1},
            {
              'index': 2,
              'choices': ['lift', 'stairs'],
            },
          ],
        }),
      );
      // the gaps are numbered in the sentence, and the fields carry the same numbers
      expect(find.textContaining('___(1)'), findsOneWidget);
      await tester.enterText(
        find.widgetWithText(TextFormField, 'Blank 1'),
        'alarm',
      );
      await tester.tap(find.byType(DropdownButtonFormField<String>));
      await tester.pumpAndSettle();
      await tester.tap(find.text('stairs').last);
      await tester.pumpAndSettle();
      expect(answer.value['blanks'], [
        {'index': 1, 'value': 'alarm'},
        {'index': 2, 'value': 'stairs'},
      ]);
    });

    testWidgets('ordering moves a step up and down', (tester) async {
      final answer = await pumpField(
        tester,
        question('matching_ordering', {
          'items': [
            {'id': 'i2', 'text': 'Evacuate'},
            {'id': 'i1', 'text': 'Alarm'},
            {'id': 'i3', 'text': 'Assemble'},
          ],
        }),
      );
      await tester.tap(find.byTooltip('Move Alarm up'));
      await tester.pump();
      expect(answer.value['orderedIds'], ['i1', 'i2', 'i3']);
      await tester.tap(find.byTooltip('Move Alarm down'));
      await tester.pump();
      expect(answer.value['orderedIds'], ['i2', 'i1', 'i3']);
      // the first cannot go up and the last cannot go down
      final first = tester.widget<IconButton>(
        find.widgetWithIcon(IconButton, Icons.arrow_upward_rounded).first,
      );
      expect(first.onPressed, isNull);
    });

    testWidgets('matching pairs', (tester) async {
      final answer = await pumpField(
        tester,
        question('matching_ordering', {
          'left': [
            {'id': 'l1', 'text': 'CO2'},
          ],
          'right': [
            {'id': 'r1', 'text': 'Electrical'},
            {'id': 'r2', 'text': 'Paper'},
          ],
        }),
      );
      await tester.tap(find.byType(DropdownButtonFormField<String>));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Electrical').last);
      await tester.pumpAndSettle();
      expect(answer.value['pairs'], [
        {'leftId': 'l1', 'rightId': 'r1'},
      ]);
    });

    testWidgets('written answer counts words and shows the rubric', (
      tester,
    ) async {
      final answer = await pumpField(
        tester,
        question('written_descriptive', {
          'minWords': 5,
          'allowAttachment': true,
          'rubric': [
            {
              'criterion': 'Route',
              'maxPoints': 4,
              'description': 'Is it clear',
            },
          ],
        }),
      );
      expect(find.textContaining('Route (4 pt): Is it clear'), findsOneWidget);
      expect(find.text('0 words (at least 5)'), findsOneWidget);
      await tester.enterText(
        find.byType(TextFormField),
        'out by the north stairs',
      );
      await tester.pump();
      expect(answer.value, {'text': 'out by the north stairs'});
      expect(find.text('5 words (at least 5)'), findsOneWidget);
      expect(wordCount('  two   words '), 2);
    });

    testWidgets('a finished answer cannot be changed', (tester) async {
      final answer = await pumpField(
        tester,
        question('mcq_single', {'options': choices}),
        initial: {'optionId': 'a'},
        editable: false,
      );
      await tester.tap(find.text('CO2'));
      await tester.pump();
      expect(answer.value, {'optionId': 'a'});
    });
  });

  group('what the server sends', () {
    test('a paper counts down by the server clock, not the phone', () {
      final paper = QuizPaper({
        'attemptId': 'att',
        'attemptNumber': 2,
        'expiresAt': '2026-01-01T10:30:00.000Z',
        'serverNow': '2026-01-01T10:00:00.000Z',
        'questions': [question('true_false', {})],
        'drafts': [
          {
            'questionId': 'q1',
            'response': {'value': true},
            'attachment': null,
          },
          {
            'questionId': 'q2',
            'response': <String, dynamic>{},
            'attachment': null,
          },
        ],
      });
      expect(paper.timeLeft, const Duration(minutes: 30));
      expect(paper.drafts, {
        'q1': {'value': true},
      });
      expect(
        QuizPaper({
          ...{
            'attemptId': 'a',
            'attemptNumber': 1,
            'questions': [],
            'drafts': [],
          },
        }).timeLeft,
        isNull,
      );
    });

    test('a result tells waiting, passed and sent-back answers apart', () {
      final result = QuizResult({
        'attemptId': 'att',
        'attemptStatus': 'submitted_pending_grading',
        'percentageScore': null,
        'isPassed': null,
        'late': true,
        'segmentStatus': 'completed_pending_final_review',
        'results': [
          {
            ...question('written_descriptive', {}),
            'response': {'text': 'x'},
            'gradingStatus': 'revision_requested',
            'pointsAwarded': null,
            'feedback': 'Name the assembly point.',
            'attachment': {'name': 'a.png', 'url': 'http://x/a.png'},
          },
        ],
      });
      expect(result.waiting, isTrue);
      expect(result.late, isTrue);
      expect(result.items.single.sentBack, isTrue);
      expect(result.items.single.attachment!.name, 'a.png');
      expect(result.items.single.feedback, 'Name the assembly point.');
    });

    test('an overview says whether the learner may start', () {
      final overview = QuizOverview({
        'quiz': {
          'title': 'Checkpoint',
          'courseTitle': 'Fire safety',
          'segmentTitle': 'Part A',
          'isFinal': false,
          'passThresholdPct': 70,
          'maxAttempts': 3,
          'questionCount': 4,
          'timeLimitSec': 600,
          'hasWritten': true,
        },
        'attemptsUsed': 1,
        'activeAttemptId': null,
        'canStart': false,
        'blocker': {'reason': 'COOLDOWN', 'message': 'Wait 10 minutes.'},
        'lastResult': null,
      });
      expect(overview.subtitle, 'Fire safety · Part A');
      expect(overview.canStart, isFalse);
      expect(overview.blockedBecause, 'Wait 10 minutes.');
      expect(overview.lastResult, isNull);
    });

    test('the course outline carries a final exam and rewatch flags', () {
      final outline = CourseOutline({
        'course': {'title': 'Fire safety'},
        'enrollment': {'progressPct': 50},
        'resumeSegmentId': null,
        'modules': [
          {
            'title': 'M1',
            'finalQuiz': {'id': 'f', 'title': 'Final', 'unlocked': false},
            'segments': [
              {
                'id': 's',
                'title': 'A',
                'type': 'video_slice',
                'status': 'failed_remediation',
                'quiz': {'id': 'q'},
                'rewatchRequired': true,
              },
            ],
          },
        ],
      });
      expect(outline.modules.single.finalQuiz!.unlocked, isFalse);
      expect(outline.modules.single.segments.single.rewatchRequired, isTrue);
    });
  });
}
