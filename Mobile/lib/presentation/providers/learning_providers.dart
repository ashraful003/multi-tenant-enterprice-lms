import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/errors/failures.dart';
import '../../domain/entities/certificate.dart';
import '../../domain/entities/course_progress.dart';
import '../../domain/entities/learning_activity.dart';
import '../../domain/entities/learning_summary.dart';
import '../controllers/auth_controller.dart';
import 'usecase_providers.dart';

String _requireUser(Ref ref) {
  final id = ref.watch(currentUserIdProvider);
  if (id == null) throw const AuthFailure('Please sign in to continue.');
  return id;
}

final learningSummaryProvider = FutureProvider<LearningSummary>((ref) async {
  final userId = ref.watch(currentUserIdProvider);
  if (userId == null) return LearningSummary.empty;
  return ref.watch(getLearningSummaryProvider)(userId);
});

final progressMapProvider = Provider<Map<String, CourseProgress>>((ref) {
  final summary = ref.watch(learningSummaryProvider).value;
  return {
    for (final e in summary?.enrolled ?? const <EnrolledCourse>[])
      e.course.id: e.progress,
  };
});

final courseProgressProvider = FutureProvider.family<CourseProgress?, String>((
  ref,
  courseId,
) async {
  final userId = ref.watch(currentUserIdProvider);
  if (userId == null) return null;
  return ref.watch(getCourseProgressProvider)(userId, courseId);
});

final dashboardProvider = FutureProvider<DashboardData>(
  (ref) => ref.watch(getDashboardDataProvider)(_requireUser(ref)),
);

final certificatesProvider = FutureProvider<List<Certificate>>(
  (ref) => ref.watch(getCertificatesProvider)(_requireUser(ref)),
);

final certificateByIdProvider = FutureProvider.family<Certificate, String>(
  (ref, id) => ref.watch(getCertificateByIdProvider)(id),
);

final certificateForCourseProvider =
    FutureProvider.family<Certificate?, String>(
      (ref, courseId) => ref.watch(getCertificateForCourseProvider)(
        _requireUser(ref),
        courseId,
      ),
    );

final learningActivityProvider = FutureProvider<LearningActivity>((ref) async {
  final userId = ref.watch(currentUserIdProvider);
  if (userId == null) return const LearningActivity.empty();
  return ref.watch(getLearningActivityProvider)(userId);
});
