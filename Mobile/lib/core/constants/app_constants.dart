class AppConstants {
  AppConstants._();

  static const String appName = 'Proshikhon';
  static const String appTagline = 'Learn · Grow · Perform';
  static const String appSlogan = 'Enterprise Learning Platform';
  static const List<String> splashWords = [
    'Learn',
    'Grow',
    'Perform',
    'Together',
  ];
  static const String splashMotto = 'PEOPLE LEARN\nBUSINESSES GROW';
  static const String splashFooter =
      'A Brighter Workforce\nA Stronger Tomorrow';
  static const String appVersion = '1.0.0';
  static const String supportEmail = 'support@proshikhon.app';

  static const String demoEmail = 'niloy.debnath@example.com';
  static const String demoPassword = 'Demo@1234';

  static const Duration splashDelay = Duration(milliseconds: 2400);
  static const int minPasswordLength = 8;
  static const int passingQuizScore = 60;
}

class HiveBoxes {
  HiveBoxes._();

  static const String user = 'userBox';
  static const String course = 'courseBox';
  static const String category = 'categoryBox';
  static const String lesson = 'lessonBox';
  static const String progress = 'progressBox';
  static const String bookmark = 'bookmarkBox';
  static const String notification = 'notificationBox';
  static const String certificate = 'certificateBox';
  static const String settings = 'settingsBox';
  static const String organization = 'organizationBox';
  static const String community = 'communityBox';
  static const String offline = 'offlineBox';
  static const String activity = 'activityBox';

  static const String meta = 'metaBox';

  static const List<String> all = [
    user,
    course,
    category,
    lesson,
    progress,
    bookmark,
    notification,
    certificate,
    settings,
    organization,
    community,
    meta,
  ];
}

class HiveTypeIds {
  HiveTypeIds._();

  static const int user = 0;
  static const int category = 1;
  static const int course = 2;
  static const int lesson = 3;
  static const int quizQuestion = 4;
  static const int progress = 5;
  static const int bookmark = 6;
  static const int notification = 7;
  static const int certificate = 8;
  static const int appSettings = 9;
  static const int organization = 10;
  static const int discussionPost = 11;
  static const int offlineDownload = 12;
}

class PrefKeys {
  PrefKeys._();

  static const String firstLaunch = 'first_launch';
  static const String onboardingCompleted = 'onboarding_completed';
  static const String isLoggedIn = 'is_logged_in';
  static const String rememberLogin = 'remember_login';
  static const String currentUserId = 'current_user_id';
  static const String lastLoginIdentifier = 'last_login_identifier';
  static const String selectedLanguage = 'selected_language';
  static const String themeMode = 'theme_mode';
  static const String notificationsEnabled = 'notifications_enabled';
  static const String selectedRole = 'selected_role';
}
