import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../domain/entities/learning_summary.dart';
import '../../presentation/controllers/auth_controller.dart';
import '../../presentation/screens/training/segment_player_screen.dart';
import '../../presentation/screens/training/training_course_screen.dart';
import '../../presentation/screens/training/training_quiz_screen.dart';
import '../../presentation/screens/training/training_screen.dart';
import '../../presentation/screens/auth/forgot_password_screen.dart';
import '../../presentation/screens/auth/login_screen.dart';
import '../../presentation/screens/auth/register_screen.dart';
import '../../presentation/screens/bookmarks/bookmarks_screen.dart';
import '../../presentation/screens/categories/categories_screen.dart';
import '../../presentation/screens/categories/category_courses_screen.dart';
import '../../presentation/screens/certificates/certificate_details_screen.dart';
import '../../presentation/screens/certificates/certificates_screen.dart';
import '../../presentation/screens/community/community_screen.dart';
import '../../presentation/screens/course_details/course_completed_screen.dart';
import '../../presentation/screens/course_details/course_details_screen.dart';
import '../../presentation/screens/course_details/module_completed_screen.dart';
import '../../presentation/screens/courses/courses_screen.dart';
import '../../presentation/screens/home/home_screen.dart';
import '../../presentation/screens/learning/my_learning_screen.dart';
import '../../presentation/screens/lesson/lesson_screen.dart';
import '../../presentation/screens/misc/info_screen.dart';
import '../../presentation/screens/misc/not_found_screen.dart';
import '../../presentation/screens/notifications/notifications_screen.dart';
import '../../presentation/screens/onboarding/onboarding_screen.dart';
import '../../presentation/screens/organization/select_organization_screen.dart';
import '../../presentation/screens/profile/change_password_screen.dart';
import '../../presentation/screens/profile/edit_profile_screen.dart';
import '../../presentation/screens/profile/profile_screen.dart';
import '../../presentation/screens/progress/course_progress_screen.dart';
import '../../presentation/screens/offline/offline_learning_screen.dart';
import '../../presentation/screens/progress/progress_screen.dart';
import '../../presentation/screens/quiz/quiz_result_screen.dart';
import '../../presentation/screens/quiz/quiz_review_screen.dart';
import '../../presentation/screens/quiz/quiz_screen.dart';
import '../../presentation/screens/settings/settings_screen.dart';
import '../../presentation/screens/shell/main_shell.dart';
import '../../presentation/screens/splash/splash_screen.dart';
import 'app_routes.dart';

final _rootKey = GlobalKey<NavigatorState>(debugLabel: 'root');

class _AuthRefresh extends ChangeNotifier {
  _AuthRefresh(Ref ref) {
    ref.listen(
      currentUserProvider.select((u) => (u?.id, u?.hasOrganization)),
      (_, _) => notifyListeners(),
    );
  }
}

final routerProvider = Provider<GoRouter>((ref) {
  final refresh = _AuthRefresh(ref);

  final router = GoRouter(
    navigatorKey: _rootKey,
    initialLocation: AppRoutes.splash,
    refreshListenable: refresh,
    debugLogDiagnostics: false,
    redirect: (context, state) {
      final location = state.matchedLocation;
      if (location == AppRoutes.splash) return null;

      final auth = ref.read(authControllerProvider);
      if (auth.isLoading && !auth.hasValue) return null;

      final loggedIn = auth.value != null;
      final isPublic =
          AppRoutes.publicRoutes.contains(location) ||
          location.startsWith('/info/');
      if (!loggedIn) return isPublic ? null : AppRoutes.login;

      final needsSetup = !auth.value!.hasOrganization;
      final onSetup = location == AppRoutes.selectOrganization;
      if (needsSetup) {
        return onSetup || location.startsWith('/info/')
            ? null
            : AppRoutes.selectOrganization;
      }
      if (onSetup ||
          location == AppRoutes.login ||
          location == AppRoutes.register) {
        return AppRoutes.home;
      }
      return null;
    },
    errorBuilder: (context, state) => const NotFoundScreen(),
    routes: [
      GoRoute(path: AppRoutes.splash, builder: (_, _) => const SplashScreen()),
      GoRoute(
        path: AppRoutes.onboarding,
        builder: (_, _) => const OnboardingScreen(),
      ),
      GoRoute(path: AppRoutes.login, builder: (_, _) => const LoginScreen()),
      GoRoute(
        path: AppRoutes.selectOrganization,
        builder: (_, _) => const SelectOrganizationScreen(),
      ),
      GoRoute(
        path: AppRoutes.register,
        builder: (_, _) => const RegisterScreen(),
      ),
      GoRoute(
        path: AppRoutes.forgotPassword,
        builder: (_, _) => const ForgotPasswordScreen(),
      ),

      StatefulShellRoute.indexedStack(
        builder: (context, state, shell) => MainShell(shell: shell),
        branches: [
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: AppRoutes.home,
                builder: (_, _) => const HomeScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: AppRoutes.learning,
                builder: (_, _) => const MyLearningScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: AppRoutes.progress,
                builder: (_, _) => const ProgressScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: AppRoutes.community,
                builder: (_, _) => const CommunityScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: AppRoutes.settings,
                builder: (_, _) => const SettingsScreen(),
              ),
            ],
          ),
        ],
      ),

      GoRoute(
        path: AppRoutes.courses,
        builder: (_, _) => const CoursesScreen(),
      ),
      GoRoute(
        path: AppRoutes.bookmarks,
        builder: (_, _) => const BookmarksScreen(),
      ),
      GoRoute(
        path: AppRoutes.profile,
        builder: (_, _) => const ProfileScreen(),
      ),
      GoRoute(
        path: AppRoutes.categories,
        builder: (_, _) => const CategoriesScreen(),
        routes: [
          GoRoute(
            path: ':id',
            builder: (_, s) =>
                CategoryCoursesScreen(categoryId: s.pathParameters['id']!),
          ),
        ],
      ),
      GoRoute(
        path: AppRoutes.training,
        builder: (_, _) => const TrainingScreen(),
        routes: [
          GoRoute(
            path: ':courseId',
            builder: (_, s) =>
                TrainingCourseScreen(courseId: s.pathParameters['courseId']!),
            routes: [
              GoRoute(
                path: 'quiz/:quizId',
                builder: (_, s) =>
                    TrainingQuizScreen(quizId: s.pathParameters['quizId']!),
              ),
              GoRoute(
                path: 'segment/:segmentId',
                builder: (_, s) => SegmentPlayerScreen(
                  segmentId: s.pathParameters['segmentId']!,
                ),
              ),
            ],
          ),
        ],
      ),
      GoRoute(
        path: '/course/:id',
        builder: (_, s) =>
            CourseDetailsScreen(courseId: s.pathParameters['id']!),
        routes: [
          GoRoute(
            path: 'lesson/:lessonId',
            builder: (_, s) => LessonScreen(
              courseId: s.pathParameters['id']!,
              lessonId: s.pathParameters['lessonId']!,
            ),
          ),
          GoRoute(
            path: 'quiz/:lessonId',
            builder: (_, s) => QuizScreen(
              courseId: s.pathParameters['id']!,
              lessonId: s.pathParameters['lessonId']!,
            ),
            routes: [
              GoRoute(
                path: 'result',
                builder: (_, s) {
                  final result = s.extra;
                  if (result is! QuizResult) return const NotFoundScreen();
                  return QuizResultScreen(result: result);
                },
                routes: [
                  GoRoute(
                    path: 'review',
                    builder: (_, s) {
                      final result = s.extra;
                      if (result is! QuizResult) return const NotFoundScreen();
                      return QuizReviewScreen(result: result);
                    },
                  ),
                ],
              ),
            ],
          ),
          GoRoute(
            path: 'completed',
            builder: (_, s) =>
                CourseCompletedScreen(courseId: s.pathParameters['id']!),
          ),
          GoRoute(
            path: 'module-completed/:module',
            builder: (_, s) => ModuleCompletedScreen(
              courseId: s.pathParameters['id']!,
              module: int.tryParse(s.pathParameters['module']!) ?? 1,
            ),
          ),
          GoRoute(
            path: 'progress',
            builder: (_, s) =>
                CourseProgressScreen(courseId: s.pathParameters['id']!),
          ),
        ],
      ),
      GoRoute(
        path: AppRoutes.offline,
        builder: (_, _) => const OfflineLearningScreen(),
      ),
      GoRoute(
        path: AppRoutes.notifications,
        builder: (_, _) => const NotificationsScreen(),
      ),
      GoRoute(
        path: AppRoutes.certificates,
        builder: (_, _) => const CertificatesScreen(),
        routes: [
          GoRoute(
            path: ':id',
            builder: (_, s) => CertificateDetailsScreen(
              certificateId: s.pathParameters['id']!,
            ),
          ),
        ],
      ),
      GoRoute(
        path: AppRoutes.editProfile,
        builder: (_, _) => const EditProfileScreen(),
      ),
      GoRoute(
        path: AppRoutes.changePassword,
        builder: (_, _) => const ChangePasswordScreen(),
      ),
      GoRoute(
        path: '/info/:page',
        builder: (_, s) {
          final page = InfoPage.values.where(
            (p) => p.name == s.pathParameters['page'],
          );
          return page.isEmpty
              ? const NotFoundScreen()
              : InfoScreen(page: page.first);
        },
      ),
    ],
  );

  ref.onDispose(() {
    refresh.dispose();
    router.dispose();
  });
  return router;
});
