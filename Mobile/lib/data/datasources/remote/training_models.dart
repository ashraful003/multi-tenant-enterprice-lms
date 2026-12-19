/// What the training service sends. Times are seconds on the segment's own timeline.
typedef Json = Map<String, dynamic>;
typedef TimeRange = (double, double);

double _num(Object? v) => (v as num?)?.toDouble() ?? 0;
List<Json> _list(Object? v) => [
  for (final item in (v as List? ?? const [])) item as Json,
];
List<TimeRange> _ranges(Object? v) => [
  for (final r in (v as List? ?? const [])) (_num((r as List)[0]), _num(r[1])),
];

const doneStatuses = {'completed', 'completed_pending_final_review'};

class TrainingCard {
  TrainingCard(Json j)
    : courseId = j['courseId'] as String,
      title = j['title'] as String? ?? '',
      isMandatory = j['isMandatory'] == true,
      isOverdue = j['isOverdue'] == true,
      isEnrolled = j['isEnrolled'] != false,
      status = j['status'] as String? ?? '',
      progressPct = _num(j['progressPct']),
      dueAt = DateTime.tryParse(j['dueAt'] as String? ?? '');

  final String courseId;
  final String title;
  final String status;
  final bool isMandatory;
  final bool isOverdue;
  final bool isEnrolled;
  final double progressPct;
  final DateTime? dueAt;
}

class TrainingDashboard {
  TrainingDashboard(Json j)
    : assigned = _list(j['roleAssignedModules']).map(TrainingCard.new).toList(),
      electives = _list(j['electiveModules']).map(TrainingCard.new).toList(),
      available = _list(j['otherAvailableModules'])
          .map(TrainingCard.new)
          .toList();

  final List<TrainingCard> assigned;
  final List<TrainingCard> electives;
  final List<TrainingCard> available;
}

class SegmentSummary {
  SegmentSummary(Json j)
    : id = j['id'] as String,
      title = j['title'] as String? ?? '',
      isVideo = j['type'] == 'video_slice',
      durationSec = _num(j['durationSec']),
      locked = j['locked'] == true,
      status = j['status'] as String? ?? '',
      coveragePct = _num(j['coveragePct']),
      hasQuiz = j['quiz'] != null,
      rewatchRequired = j['rewatchRequired'] == true;

  final String id;
  final String title;
  final String status;
  final bool isVideo;
  final bool locked;
  final bool hasQuiz;
  final bool rewatchRequired;
  final double durationSec;
  final double coveragePct;
}

class CourseOutline {
  CourseOutline(Json j)
    : title = (j['course'] as Json)['title'] as String? ?? '',
      progressPct = _num((j['enrollment'] as Json)['progressPct']),
      resumeSegmentId = j['resumeSegmentId'] as String?,
      modules = _list(j['modules'])
          .map(
            (m) => (
              title: m['title'] as String? ?? '',
              segments: _list(m['segments']).map(SegmentSummary.new).toList(),
              finalQuiz: m['finalQuiz'] == null
                  ? null
                  : (
                      id: (m['finalQuiz'] as Json)['id'] as String,
                      title: (m['finalQuiz'] as Json)['title'] as String,
                      unlocked: (m['finalQuiz'] as Json)['unlocked'] == true,
                    ),
            ),
          )
          .toList();

  final String title;
  final double progressPct;
  final String? resumeSegmentId;
  final List<
    ({
      String title,
      List<SegmentSummary> segments,
      ({String id, String title, bool unlocked})? finalQuiz,
    })
  >
  modules;
}

class SlideMedia {
  SlideMedia(Json j)
    : page = (j['page'] as num).toInt(),
      offsetSec = _num(j['offsetSec']),
      spanSec = _num(j['spanSec']),
      audioDurationSec = _num(j['audioDurationSec']),
      imageUrl = j['imageUrl'] as String? ?? '',
      audioUrl = j['audioUrl'] as String? ?? '',
      transcript = j['transcript'] as String? ?? '';

  final int page;
  final double offsetSec;
  final double spanSec;
  final double audioDurationSec;
  final String imageUrl;
  final String audioUrl;
  final String transcript;
}

class PlaySession {
  PlaySession._(this.playSessionId, this._segment, this._progress, this._media);
  factory PlaySession(Json j) => PlaySession._(
    j['playSessionId'] as String,
    j['segment'] as Json,
    j['progress'] as Json,
    j['media'] as Json,
  );

  final String playSessionId;
  final Json _segment;
  final Json _progress;
  final Json _media;

  String get segmentId => _segment['id'] as String;
  String get title => _segment['title'] as String? ?? '';
  double get durationSec => _num(_segment['durationSec']);
  double get minWatchPct => _num(_segment['minWatchPct']);
  double get maxPlaybackRate => _num(_segment['maxPlaybackRate']);
  bool get requireFocus => _segment['requireTabFocus'] == true;
  bool get allowSeekAfterComplete => _segment['allowSeekAfterComplete'] == true;
  int? get idleCheckSec => (_segment['idleCheckIntervalSec'] as num?)?.toInt();
  String? get quizId => _segment['quizId'] as String?;
  String get courseId => _segment['courseId'] as String;
  bool get hasQuiz => quizId != null;

  String get status => _progress['status'] as String? ?? '';
  double get maxWatchedSec => _num(_progress['maxWatchedSec']);
  double get lastPositionSec => _num(_progress['lastPositionSec']);
  int? get lastSlidePage => (_progress['lastSlidePage'] as num?)?.toInt();
  List<TimeRange> get watchedRanges => _ranges(_progress['watchedRanges']);
  Set<int> get scrolledPages => {
    for (final p in (_progress['scrolledPages'] as List? ?? const []))
      (p as num).toInt(),
  };
  bool get completedBefore =>
      doneStatuses.contains(status) || _progress['firstCompletedAt'] != null;

  bool get isVideo => _media['kind'] == 'video';
  String get hlsUrl => _media['hlsUrl'] as String;
  double get startSec => _num(_media['startSec']);
  List<SlideMedia> get slides =>
      _list(_media['slides']).map(SlideMedia.new).toList();
}

class PlayAnswer {
  PlayAnswer(Json j)
    : status = j['status'] as String? ?? '',
      maxWatchedSec = _num(j['maxWatchedSec']),
      watchedRanges = _ranges(j['watchedRanges']),
      reason = j['reason'] as String?,
      completePages = j['slides'] == null
          ? null
          : {
              for (final s in _list(j['slides']))
                if (s['complete'] == true) (s['page'] as num).toInt(),
            };

  final String status;
  final double maxWatchedSec;
  final List<TimeRange> watchedRanges;
  final String? reason;
  final Set<int>? completePages;

  bool get notCounted => reason == 'FORWARD_SKIP_OR_CLOCK_TAMPER';
}

/// The server's verdict on one offline batch (§8.5).
class OfflineSyncReply {
  OfflineSyncReply(Json j)
    : accepted = (j['accepted'] as num?)?.toInt() ?? 0,
      rejected = _list(j['rejected']).length,
      creditedSec = _num(j['creditedSec']),
      replayed = j['replayed'] == true,
      reasons = {
        for (final r in _list(j['rejected'])) r['reason'] as String? ?? '',
      };

  final int accepted;
  final int rejected;
  final double creditedSec;
  final bool replayed;
  final Set<String> reasons;
}
