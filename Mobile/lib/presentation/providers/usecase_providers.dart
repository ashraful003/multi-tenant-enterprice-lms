import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../domain/usecases/auth_usecases.dart';
import '../../domain/usecases/bookmark_usecases.dart';
import '../../domain/usecases/certificate_usecases.dart';
import '../../domain/usecases/activity_usecases.dart';
import '../../domain/usecases/community_usecases.dart';
import '../../domain/usecases/offline_usecases.dart';
import '../../domain/usecases/course_usecases.dart';
import '../../domain/usecases/dashboard_usecases.dart';
import '../../domain/usecases/notification_usecases.dart';
import '../../domain/usecases/organization_usecases.dart';
import '../../domain/usecases/progress_usecases.dart';
import '../../domain/usecases/settings_usecases.dart';
import 'repository_providers.dart';

final restoreSessionProvider = Provider(
  (ref) => RestoreSession(ref.watch(authRepositoryProvider)),
);
final loginUserProvider = Provider(
  (ref) => LoginUser(
    ref.watch(authRepositoryProvider),
    ref.watch(notificationRepositoryProvider),
  ),
);
final loginWithSocialProvider = Provider(
  (ref) => LoginWithSocial(
    ref.watch(authRepositoryProvider),
    ref.watch(notificationRepositoryProvider),
  ),
);
final registerUserProvider = Provider(
  (ref) => RegisterUser(
    ref.watch(authRepositoryProvider),
    ref.watch(notificationRepositoryProvider),
  ),
);
final logoutUserProvider = Provider(
  (ref) => LogoutUser(ref.watch(authRepositoryProvider)),
);
final updateProfileProvider = Provider(
  (ref) => UpdateProfile(ref.watch(authRepositoryProvider)),
);
final changePasswordProvider = Provider(
  (ref) => ChangePassword(ref.watch(authRepositoryProvider)),
);
final requestPasswordResetProvider = Provider(
  (ref) => RequestPasswordReset(ref.watch(authRepositoryProvider)),
);
final resetPasswordProvider = Provider(
  (ref) => ResetPassword(ref.watch(authRepositoryProvider)),
);
final getLastLoginIdentifierProvider = Provider(
  (ref) => GetLastLoginIdentifier(ref.watch(authRepositoryProvider)),
);

final getOrganizationsProvider = Provider(
  (ref) => GetOrganizations(ref.watch(organizationRepositoryProvider)),
);
final findOrganizationByCodeProvider = Provider(
  (ref) => FindOrganizationByCode(ref.watch(organizationRepositoryProvider)),
);
final joinOrganizationProvider = Provider(
  (ref) => JoinOrganization(
    ref.watch(organizationRepositoryProvider),
    ref.watch(authRepositoryProvider),
  ),
);

final getDiscussionsProvider = Provider(
  (ref) => GetDiscussions(ref.watch(communityRepositoryProvider)),
);
final askQuestionProvider = Provider(
  (ref) => AskQuestion(ref.watch(communityRepositoryProvider)),
);
final togglePostLikeProvider = Provider(
  (ref) => TogglePostLike(ref.watch(communityRepositoryProvider)),
);

final getCoursesProvider = Provider(
  (ref) => GetCourses(ref.watch(courseRepositoryProvider)),
);
final getCourseByIdProvider = Provider(
  (ref) => GetCourseById(ref.watch(courseRepositoryProvider)),
);
final getCoursesByCategoryProvider = Provider(
  (ref) => GetCoursesByCategory(ref.watch(courseRepositoryProvider)),
);
final searchCoursesProvider = Provider(
  (ref) => SearchCourses(ref.watch(courseRepositoryProvider)),
);
final getCourseLessonsProvider = Provider(
  (ref) => GetCourseLessons(ref.watch(courseRepositoryProvider)),
);
final getLessonByIdProvider = Provider(
  (ref) => GetLessonById(ref.watch(courseRepositoryProvider)),
);
final getCategoriesProvider = Provider(
  (ref) => GetCategories(ref.watch(categoryRepositoryProvider)),
);
final getCategoryByIdProvider = Provider(
  (ref) => GetCategoryById(ref.watch(categoryRepositoryProvider)),
);

final getBookmarkIdsProvider = Provider(
  (ref) => GetBookmarkIds(ref.watch(bookmarkRepositoryProvider)),
);
final getBookmarkedCoursesProvider = Provider(
  (ref) => GetBookmarkedCourses(
    ref.watch(bookmarkRepositoryProvider),
    ref.watch(courseRepositoryProvider),
  ),
);
final bookmarkCourseProvider = Provider(
  (ref) => BookmarkCourse(ref.watch(bookmarkRepositoryProvider)),
);
final removeBookmarkProvider = Provider(
  (ref) => RemoveBookmark(ref.watch(bookmarkRepositoryProvider)),
);

final getCourseProgressProvider = Provider(
  (ref) => GetCourseProgress(ref.watch(progressRepositoryProvider)),
);
final enrollInCourseProvider = Provider(
  (ref) => EnrollInCourse(
    ref.watch(progressRepositoryProvider),
    ref.watch(courseRepositoryProvider),
  ),
);
final trackLessonVisitProvider = Provider(
  (ref) => TrackLessonVisit(
    ref.watch(progressRepositoryProvider),
    ref.watch(enrollInCourseProvider),
  ),
);
final completeLessonProvider = Provider(
  (ref) => CompleteLesson(
    progress: ref.watch(progressRepositoryProvider),
    courses: ref.watch(courseRepositoryProvider),
    certificates: ref.watch(certificateRepositoryProvider),
    notifications: ref.watch(notificationRepositoryProvider),
    enroll: ref.watch(enrollInCourseProvider),
  ),
);
final submitQuizProvider = Provider(
  (ref) => SubmitQuiz(
    ref.watch(progressRepositoryProvider),
    ref.watch(enrollInCourseProvider),
    ref.watch(completeLessonProvider),
  ),
);
final getLearningSummaryProvider = Provider(
  (ref) => GetLearningSummary(
    ref.watch(progressRepositoryProvider),
    ref.watch(courseRepositoryProvider),
    ref.watch(certificateRepositoryProvider),
  ),
);

final getNotificationsProvider = Provider(
  (ref) => GetNotifications(ref.watch(notificationRepositoryProvider)),
);
final markNotificationReadProvider = Provider(
  (ref) => MarkNotificationRead(ref.watch(notificationRepositoryProvider)),
);
final markAllNotificationsReadProvider = Provider(
  (ref) => MarkAllNotificationsRead(ref.watch(notificationRepositoryProvider)),
);
final deleteNotificationProvider = Provider(
  (ref) => DeleteNotification(ref.watch(notificationRepositoryProvider)),
);

final getCertificatesProvider = Provider(
  (ref) => GetCertificates(ref.watch(certificateRepositoryProvider)),
);
final getCertificateByIdProvider = Provider(
  (ref) => GetCertificateById(ref.watch(certificateRepositoryProvider)),
);
final getCertificateForCourseProvider = Provider(
  (ref) => GetCertificateForCourse(ref.watch(certificateRepositoryProvider)),
);
final recordCertificateActionProvider = Provider(
  (ref) => RecordCertificateAction(ref.watch(certificateRepositoryProvider)),
);

final getDashboardDataProvider = Provider(
  (ref) => GetDashboardData(
    getCourses: ref.watch(getCoursesProvider),
    getCategories: ref.watch(getCategoriesProvider),
    getSummary: ref.watch(getLearningSummaryProvider),
    getNotifications: ref.watch(getNotificationsProvider),
  ),
);

final getSettingsProvider = Provider(
  (ref) => GetSettings(ref.watch(settingsRepositoryProvider)),
);
final updateSettingsProvider = Provider(
  (ref) => UpdateSettings(ref.watch(settingsRepositoryProvider)),
);
final checkOnboardingStatusProvider = Provider(
  (ref) => CheckOnboardingStatus(ref.watch(settingsRepositoryProvider)),
);
final completeOnboardingProvider = Provider(
  (ref) => CompleteOnboarding(ref.watch(settingsRepositoryProvider)),
);
final initializeLocalDataProvider = Provider(
  (ref) => InitializeLocalData(ref.watch(settingsRepositoryProvider)),
);
final clearLocalDataProvider = Provider(
  (ref) => ClearLocalData(ref.watch(settingsRepositoryProvider)),
);

final getDownloadsProvider = Provider(
  (ref) => GetDownloads(ref.watch(offlineRepositoryProvider)),
);
final startDownloadProvider = Provider(
  (ref) => StartDownload(ref.watch(offlineRepositoryProvider)),
);
final saveDownloadsProvider = Provider(
  (ref) => SaveDownloads(ref.watch(offlineRepositoryProvider)),
);
final removeDownloadProvider = Provider(
  (ref) => RemoveDownload(ref.watch(offlineRepositoryProvider)),
);

final getLearningActivityProvider = Provider(
  (ref) => GetLearningActivity(ref.watch(activityRepositoryProvider)),
);
final recordLearningTimeProvider = Provider(
  (ref) => RecordLearningTime(ref.watch(activityRepositoryProvider)),
);
