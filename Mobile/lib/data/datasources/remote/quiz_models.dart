import 'training_models.dart';

/// Section quizzes, as the training service sends them. Answer keys are never among them.
typedef Choice = ({String id, String text});

double _num(Object? v) => (v as num?)?.toDouble() ?? 0;
List<Json> _list(Object? v) => [
  for (final item in (v as List? ?? const [])) item as Json,
];
List<Choice> _choices(Object? v) => [
  for (final c in _list(v)) (id: c['id'] as String, text: c['text'] as String),
];

class QuizQuestion {
  QuizQuestion(this.json);

  final Json json;

  String get id => json['id'] as String;
  String get type => json['type'] as String;
  String get prompt => json['prompt'] as String? ?? '';
  double get points => _num(json['points']);
  List<Choice> get options => _choices(json['options']);
  List<Choice> get items => _choices(json['items']);
  List<Choice> get left => _choices(json['left']);
  List<Choice> get right => _choices(json['right']);
  List<({int index, List<String>? choices})> get blanks => [
    for (final b in _list(json['blanks']))
      (
        index: (b['index'] as num).toInt(),
        choices: (b['choices'] as List?)?.cast<String>(),
      ),
  ];
  int get minWords => (json['minWords'] as num?)?.toInt() ?? 0;
  bool get allowAttachment => json['allowAttachment'] == true;
  List<({String criterion, double maxPoints, String? description})>
  get rubric => [
    for (final c in _list(json['rubric']))
      (
        criterion: c['criterion'] as String,
        maxPoints: _num(c['maxPoints']),
        description: c['description'] as String?,
      ),
  ];
}

typedef QuizAttachment = ({String name, String url});

QuizAttachment? _attachment(Object? v) =>
    v is Json ? (name: v['name'] as String, url: v['url'] as String) : null;

class QuizPaper {
  QuizPaper(Json j)
    : attemptId = j['attemptId'] as String,
      attemptNumber = (j['attemptNumber'] as num).toInt(),
      expiresAt = DateTime.tryParse(j['expiresAt'] as String? ?? ''),
      serverNow = DateTime.tryParse(j['serverNow'] as String? ?? ''),
      questions = _list(j['questions']).map(QuizQuestion.new).toList(),
      drafts = {
        for (final d in _list(j['drafts']))
          if ((d['response'] as Json).isNotEmpty)
            d['questionId'] as String: d['response'] as Json,
      },
      attachments = {
        for (final d in _list(j['drafts']))
          if (_attachment(d['attachment']) != null)
            d['questionId'] as String: _attachment(d['attachment'])!,
      };

  final String attemptId;
  final int attemptNumber;
  final DateTime? expiresAt;
  final DateTime? serverNow;
  final List<QuizQuestion> questions;
  final Map<String, Json> drafts;
  final Map<String, QuizAttachment> attachments;

  /// Time left by the server's clock, not the phone's.
  Duration? get timeLeft => expiresAt == null || serverNow == null
      ? null
      : expiresAt!.difference(serverNow!);
}

class QuizResultItem {
  QuizResultItem(Json j)
    : question = QuizQuestion(j),
      response = j['response'] as Json? ?? const {},
      attachment = _attachment(j['attachment']),
      gradingStatus = j['gradingStatus'] as String? ?? '',
      pointsAwarded = (j['pointsAwarded'] as num?)?.toDouble(),
      feedback = j['feedback'] as String?,
      explanation = j['explanation'] as String?;

  final QuizQuestion question;
  final Json response;
  final QuizAttachment? attachment;
  final String gradingStatus;
  final double? pointsAwarded;
  final String? feedback;
  final String? explanation;

  bool get sentBack => gradingStatus == 'revision_requested';
}

class QuizResult {
  QuizResult(Json j)
    : attemptId = j['attemptId'] as String,
      attemptStatus = j['attemptStatus'] as String? ?? '',
      percentageScore = (j['percentageScore'] as num?)?.toDouble(),
      isPassed = j['isPassed'] as bool?,
      items = _list(j['results']).map(QuizResultItem.new).toList(),
      late = j['late'] == true,
      segmentStatus = j['segmentStatus'] as String?,
      rewatchRequired = j['rewatchRequired'] == true;

  final String attemptId;
  final String attemptStatus;
  final double? percentageScore;
  final bool? isPassed;
  final List<QuizResultItem> items;
  final bool late;
  final String? segmentStatus;
  final bool rewatchRequired;

  bool get waiting => attemptStatus == 'submitted_pending_grading';
}

class QuizOverview {
  QuizOverview._(this._quiz, this._json);
  factory QuizOverview(Json j) => QuizOverview._(j['quiz'] as Json, j);

  final Json _quiz;
  final Json _json;

  String get title => _quiz['title'] as String? ?? '';
  String get subtitle => _quiz['isFinal'] == true
      ? '${_quiz['courseTitle']} · Final exam'
      : '${_quiz['courseTitle']} · ${_quiz['segmentTitle']}';
  num get passThresholdPct => _quiz['passThresholdPct'] as num? ?? 0;
  int get maxAttempts => (_quiz['maxAttempts'] as num?)?.toInt() ?? 0;
  int get questionCount => (_quiz['questionCount'] as num?)?.toInt() ?? 0;
  int? get timeLimitSec => (_quiz['timeLimitSec'] as num?)?.toInt();
  bool get hasWritten => _quiz['hasWritten'] == true;

  int get attemptsUsed => (_json['attemptsUsed'] as num?)?.toInt() ?? 0;
  bool get running => _json['activeAttemptId'] != null;
  bool get canStart => _json['canStart'] == true;
  String? get blockedBecause =>
      (_json['blocker'] as Json?)?['message'] as String?;
  QuizResult? get lastResult => _json['lastResult'] == null
      ? null
      : QuizResult(_json['lastResult'] as Json);
}
