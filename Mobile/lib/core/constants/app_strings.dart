class AppStrings {
  const AppStrings._(this._v);

  final Map<String, String> _v;

  static AppStrings of(String languageCode) =>
      AppStrings._(languageCode == 'bn' ? _bn : _en);

  String _t(String key) => _v[key] ?? _en[key] ?? key;

  String get(String key) => _t(key);

  String get home => _t('home');
  String get courses => _t('courses');
  String get myLearning => _t('myLearning');
  String get bookmarks => _t('bookmarks');
  String get profile => _t('profile');
  String get settings => _t('settings');
  String get progress => _t('progress');
  String get community => _t('community');
  String get notifications => _t('notifications');
  String get certificates => _t('certificates');
  String get categories => _t('categories');
  String get continueLearning => _t('continueLearning');
  String get continueJourney => _t('continueJourney');
  String get featured => _t('featured');
  String get popularCourses => _t('popularCourses');
  String get recommended => _t('recommended');
  String get myProgress => _t('myProgress');
  String get viewAll => _t('viewAll');
  String get searchCourses => _t('searchCourses');
  String get goodMorning => _t('goodMorning');
  String get goodAfternoon => _t('goodAfternoon');
  String get goodEvening => _t('goodEvening');
  String get logout => _t('logout');
  String get getStarted => _t('getStarted');
  String get haveAccount => _t('haveAccount');
  String get skip => _t('skip');

  String greeting(DateTime now) {
    if (now.hour < 12) return goodMorning;
    if (now.hour < 17) return goodAfternoon;
    return goodEvening;
  }

  static const Map<String, String> _en = {
    'home': 'Home',
    'courses': 'Courses',
    'myLearning': 'My Learning',
    'bookmarks': 'Saved',
    'profile': 'Profile',
    'settings': 'Settings',
    'progress': 'Progress',
    'community': 'Community',
    'notifications': 'Notifications',
    'certificates': 'Certificates',
    'categories': 'Categories',
    'continueLearning': 'Continue Learning',
    'continueJourney': 'Continue your learning journey',
    'featured': 'Featured Training',
    'popularCourses': 'Popular Courses',
    'recommended': 'Recommended for You',
    'myProgress': 'My Progress',
    'viewAll': 'View All',
    'searchCourses': 'Search courses, skills or instructors',
    'goodMorning': 'Good Morning',
    'goodAfternoon': 'Good Afternoon',
    'goodEvening': 'Good Evening',
    'logout': 'Log Out',
    'getStarted': 'Get Started',
    'haveAccount': 'I already have an account',
    'skip': 'Skip',
    'onb1Title': 'Your Learning Journey Starts Here',
    'onb1Desc': 'Gain new skills, complete training, and build a brighter tomorrow — all in one place.',
    'onb2Title': 'Learn New Skills',
    'onb2Desc': 'Explore courses in IT, design, marketing and career development, built for Bangladesh.',
    'onb3Title': 'Follow Professional Training',
    'onb3Desc': 'Step-by-step lessons from industry experts, with knowledge checks that make it stick.',
    'onb4Title': 'Track Your Progress',
    'onb4Desc': 'Pick up where you left off and earn certificates as you complete courses.',
    'cardWatch': 'Watch Courses',
    'cardAssess': 'Take Assessments',
    'cardCertify': 'Earn Certificates',
    'cardTrack': 'Track Your Progress',
    'cardIt': 'IT & Software',
    'cardDesign': 'UI/UX Design',
    'cardMarketing': 'Digital Marketing',
    'cardCareer': 'Career Growth',
    'cardExperts': 'Expert Instructors',
    'cardSteps': 'Step-by-step Lessons',
    'cardChecks': 'Knowledge Checks',
    'cardOffline': 'Learn Offline',
    'cardResume': 'Resume Anytime',
    'cardReports': 'Progress Reports',
    'cardScores': 'Quiz Scores',
    'cardBadges': 'Your Certificates',
  };

  static const Map<String, String> _bn = {
    'home': 'হোম',
    'courses': 'কোর্স',
    'myLearning': 'আমার শিক্ষা',
    'bookmarks': 'সংরক্ষিত',
    'profile': 'প্রোফাইল',
    'settings': 'সেটিংস',
    'progress': 'অগ্রগতি',
    'community': 'কমিউনিটি',
    'notifications': 'নোটিফিকেশন',
    'certificates': 'সার্টিফিকেট',
    'categories': 'ক্যাটাগরি',
    'continueLearning': 'শেখা চালিয়ে যান',
    'continueJourney': 'আপনার শেখার যাত্রা চালিয়ে যান',
    'featured': 'বিশেষ প্রশিক্ষণ',
    'popularCourses': 'জনপ্রিয় কোর্স',
    'recommended': 'আপনার জন্য প্রস্তাবিত',
    'myProgress': 'আমার অগ্রগতি',
    'viewAll': 'সব দেখুন',
    'searchCourses': 'কোর্স, দক্ষতা বা প্রশিক্ষক খুঁজুন',
    'goodMorning': 'শুভ সকাল',
    'goodAfternoon': 'শুভ অপরাহ্ন',
    'goodEvening': 'শুভ সন্ধ্যা',
    'logout': 'লগ আউট',
    'getStarted': 'শুরু করুন',
    'haveAccount': 'আমার আগে থেকেই অ্যাকাউন্ট আছে',
    'skip': 'এড়িয়ে যান',
    'onb1Title': 'আপনার শেখার যাত্রা শুরু হোক এখানে',
    'onb1Desc': 'নতুন দক্ষতা অর্জন করুন, প্রশিক্ষণ সম্পন্ন করুন এবং উজ্জ্বল ভবিষ্যৎ গড়ুন — সবকিছু এক জায়গায়।',
    'onb2Title': 'নতুন দক্ষতা শিখুন',
    'onb2Desc':
        'আইটি, ডিজাইন, মার্কেটিং ও ক্যারিয়ার উন্নয়নের কোর্স ঘুরে দেখুন।',
    'onb3Title': 'পেশাদার প্রশিক্ষণ নিন',
    'onb3Desc': 'বিশেষজ্ঞদের ধাপে ধাপে পাঠ এবং জ্ঞান যাচাই।',
    'onb4Title': 'আপনার অগ্রগতি দেখুন',
    'onb4Desc': 'যেখানে থেমেছিলেন সেখান থেকে শুরু করুন এবং কোর্স শেষে সার্টিফিকেট অর্জন করুন।',
    'cardWatch': 'কোর্স দেখুন',
    'cardAssess': 'মূল্যায়ন দিন',
    'cardCertify': 'সার্টিফিকেট অর্জন',
    'cardTrack': 'অগ্রগতি দেখুন',
    'cardIt': 'আইটি ও সফটওয়্যার',
    'cardDesign': 'ইউআই/ইউএক্স ডিজাইন',
    'cardMarketing': 'ডিজিটাল মার্কেটিং',
    'cardCareer': 'ক্যারিয়ার উন্নয়ন',
    'cardExperts': 'বিশেষজ্ঞ প্রশিক্ষক',
    'cardSteps': 'ধাপে ধাপে পাঠ',
    'cardChecks': 'জ্ঞান যাচাই',
    'cardOffline': 'অফলাইনে শিখুন',
    'cardResume': 'যেকোনো সময় আবার শুরু',
    'cardReports': 'অগ্রগতি রিপোর্ট',
    'cardScores': 'কুইজের ফলাফল',
    'cardBadges': 'আপনার সার্টিফিকেট',
  };
}
