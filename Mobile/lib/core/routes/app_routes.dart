class AppRoutes {
  AppRoutes._();

  static const String splash = '/splash';
  static const String onboarding = '/onboarding';
  static const String login = '/login';
  static const String register = '/register';
  static const String forgotPassword = '/forgot-password';

  static const String home = '/home';
  static const String courses = '/courses';
  static const String learning = '/learning';
  static const String bookmarks = '/bookmarks';
  static const String profile = '/profile';
  static const String progress = '/progress';
  static const String community = '/community';

  static const String categories = '/categories';
  static const String notifications = '/notifications';

  static const String certificates = '/certificates';

  static const String offline = '/offline';
  static const String settings = '/settings';
  static const String editProfile = '/edit-profile';
  static const String changePassword = '/change-password';

  static const String selectOrganization = '/select-organization';
  static const String training = '/training';

  static const Set<String> publicRoutes = {
    splash,
    onboarding,
    login,
    register,
    forgotPassword,
  };

  static String category(String id) => '$categories/$id';
  static String trainingCourse(String id) => '$training/$id';
  static String trainingQuiz(String courseId, String quizId) =>
      '$training/$courseId/quiz/$quizId';
  static String trainingSegment(String courseId, String segmentId) =>
      '$training/$courseId/segment/$segmentId';
  static String course(String id) => '/course/$id';
  static String lesson(String courseId, String lessonId) =>
      '/course/$courseId/lesson/$lessonId';
  static String quiz(String courseId, String lessonId) =>
      '/course/$courseId/quiz/$lessonId';
  static String quizResult(String courseId, String lessonId) =>
      '/course/$courseId/quiz/$lessonId/result';
  static String quizReview(String courseId, String lessonId) =>
      '/course/$courseId/quiz/$lessonId/result/review';
  static String courseCompleted(String courseId) =>
      '/course/$courseId/completed';
  static String moduleCompleted(String courseId, int module) =>
      '/course/$courseId/module-completed/$module';
  static String courseProgress(String courseId) => '/course/$courseId/progress';
  static String certificate(String id) => '$certificates/$id';
  static String info(InfoPage page) => '/info/${page.name}';
}

enum InfoPage { about, privacy, terms, help, faq }
