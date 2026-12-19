import 'package:proshikhon/core/constants/app_constants.dart';
import 'package:proshikhon/domain/entities/app_notification.dart';
import 'package:proshikhon/domain/entities/lesson.dart';
import 'package:proshikhon/data/models/category_model.dart';
import 'package:proshikhon/data/models/course_model.dart';
import 'package:proshikhon/data/models/lesson_model.dart';
import 'package:proshikhon/data/models/notification_model.dart';
import 'catalog_seed.dart';

class DummyData {
  DummyData._();

  static const List<CategoryModel> categories = [
    CategoryModel(
      id: 'it_software',
      name: 'IT & Software',
      description: 'Support, networking and IT operations',
      iconKey: 'it',
      colorValue: 0xFF2563EB,
      order: 0,
    ),
    CategoryModel(
      id: 'mobile_dev',
      name: 'Mobile App Development',
      description: 'Flutter, Android and iOS apps',
      iconKey: 'mobile',
      colorValue: 0xFF7C3AED,
      order: 1,
    ),
    CategoryModel(
      id: 'web_dev',
      name: 'Web Development',
      description: 'Frontend, backend and full-stack web',
      iconKey: 'web',
      colorValue: 0xFF0EA5E9,
      order: 2,
    ),
    CategoryModel(
      id: 'programming',
      name: 'Programming',
      description: 'Languages, algorithms and problem solving',
      iconKey: 'code',
      colorValue: 0xFF16A34A,
      order: 3,
    ),
    CategoryModel(
      id: 'database',
      name: 'Database',
      description: 'SQL, data modelling and administration',
      iconKey: 'database',
      colorValue: 0xFFF59E0B,
      order: 4,
    ),
    CategoryModel(
      id: 'uiux',
      name: 'UI/UX Design',
      description: 'Research, interface and product design',
      iconKey: 'design',
      colorValue: 0xFFEC4899,
      order: 5,
    ),
    CategoryModel(
      id: 'marketing',
      name: 'Digital Marketing',
      description: 'SEO, social media and growth',
      iconKey: 'marketing',
      colorValue: 0xFFF97316,
      order: 6,
    ),
    CategoryModel(
      id: 'security',
      name: 'Cyber Security',
      description: 'Awareness, defence and compliance',
      iconKey: 'security',
      colorValue: 0xFFE5484D,
      order: 7,
    ),
    CategoryModel(
      id: 'cloud',
      name: 'Cloud Computing',
      description: 'AWS, Azure and DevOps',
      iconKey: 'cloud',
      colorValue: 0xFF0891B2,
      order: 8,
    ),
    CategoryModel(
      id: 'career',
      name: 'Career Development',
      description: 'Soft skills, safety and leadership',
      iconKey: 'career',
      colorValue: 0xFF14B8A6,
      order: 9,
    ),
  ];

  static ({List<CourseModel> courses, List<LessonModel> lessons}) catalog() {
    final courses = <CourseModel>[];
    final lessons = <LessonModel>[];
    final now = DateTime.now();

    for (final seed in catalogSeed) {
      final courseLessons = _lessonsFor(seed);
      lessons.addAll(courseLessons);
      final totalSeconds = courseLessons.fold<int>(
        0,
        (sum, l) => sum + l.durationSeconds,
      );
      courses.add(
        CourseModel(
          id: seed.id,
          title: seed.title,
          subtitle: seed.subtitle,
          description: seed.description,
          instructor: seed.instructor,
          instructorTitle: seed.instructorTitle,
          categoryId: seed.categoryId,
          image: seed.image,
          durationMinutes: (totalSeconds / 60).round(),
          difficulty: seed.difficulty,
          rating: seed.rating,
          ratingCount: seed.ratingCount,
          learnersCount: seed.learners,
          lessonIds: courseLessons.map((l) => l.id).toList(),
          learningOutcomes: seed.outcomes,
          targetAudience: seed.audience,
          createdAt: now.subtract(Duration(days: seed.daysAgo)),
          tags: seed.tags,
          isFeatured: seed.featured,
          isPopular: seed.popular,
        ),
      );
    }
    return (courses: courses, lessons: lessons);
  }

  static List<LessonModel> _lessonsFor(CourseSeed seed) {
    final result = <LessonModel>[];
    var order = 0;
    for (final section in seed.sections) {
      for (final l in section.lessons) {
        order++;
        result.add(
          LessonModel(
            id: '${seed.id}_l$order',
            courseId: seed.id,
            section: section.title,
            order: order,
            title: l.title,
            description: l.summary,
            content: _content(seed, l),
            type: l.type,
            durationSeconds: l.seconds,
            keyPoints: [
              'Understand the core ideas behind "${l.title}"',
              'Apply the concept in a short hands-on exercise',
              'Avoid the most common beginner mistakes',
            ],
          ),
        );
      }
    }

    order++;
    result.add(
      LessonModel(
        id: '${seed.id}_quiz',
        courseId: seed.id,
        section: 'Final Assessment',
        order: order,
        title: 'Knowledge Check',
        description: 'Test what you have learned in ${seed.title}.',
        content:
            'Answer ${seed.quiz.length} questions to complete the course. '
            'You need ${AppConstants.passingQuizScore}% or more to pass. You can '
            'retake the quiz anytime.',
        type: LessonType.quiz,
        durationSeconds: seed.quiz.length * 60,
        questions: [
          for (var i = 0; i < seed.quiz.length; i++)
            QuizQuestionModel(
              id: '${seed.id}_q${i + 1}',
              question: seed.quiz[i].question,
              options: seed.quiz[i].options,
              correctIndex: seed.quiz[i].answer,
              explanation: seed.quiz[i].why,
            ),
        ],
      ),
    );
    return result;
  }

  static String _content(CourseSeed course, LessonSeed lesson) {
    return '${lesson.summary}\n\n'
        'In this lesson of ${course.title}, ${course.instructor} walks you '
        'through "${lesson.title}" step by step, using practical '
        'examples drawn from real projects and teams in Bangladesh. Take '
        'notes as you go and pause whenever you need to try something '
        'yourself.\n\n'
        'By the end of the lesson you should be able to explain the idea in '
        'your own words and apply it to a small task at work or in your '
        'studies.\n\n'
        'Practice task: spend ten minutes applying what you learned. Write '
        'down one way you will use "${lesson.title}" in your '
        'current role or project, then share it with a colleague or study '
        'partner.';
  }

  static List<NotificationModel> notificationsFor(String userId) {
    final now = DateTime.now();
    NotificationModel n(
      String key,
      String title,
      String message,
      NotificationType type,
      Duration ago, {
      bool read = false,
      String? courseId,
    }) {
      return NotificationModel(
        id: 'ntf_${userId}_$key',
        userId: userId,
        title: title,
        message: message,
        type: type,
        createdAt: now.subtract(ago),
        isRead: read,
        courseId: courseId,
      );
    }

    return [
      n(
        'welcome',
        'Welcome to Proshikhon',
        'Your learning journey starts here. Explore courses picked for you.',
        NotificationType.system,
        const Duration(minutes: 5),
      ),
      n(
        'new_uiux',
        'New course available',
        'UI/UX Design Principles with Figma is now live. Start learning today!',
        NotificationType.newCourse,
        const Duration(hours: 2),
        courseId: 'uiux-figma',
      ),
      n(
        'reminder',
        'Course reminder',
        'You are 60% through Flutter App Development. Keep the streak going!',
        NotificationType.reminder,
        const Duration(hours: 20),
        courseId: 'flutter-masterclass',
      ),
      n(
        'new_react',
        'Trending this week',
        'Modern Web Development with React is trending among learners in Dhaka.',
        NotificationType.newCourse,
        const Duration(days: 2),
        read: true,
        courseId: 'react-web',
      ),
      n(
        'security_tip',
        'Security tip of the week',
        'Turn on multi-factor authentication for all your work accounts.',
        NotificationType.system,
        const Duration(days: 4),
        read: true,
        courseId: 'cyber-security-awareness',
      ),
    ];
  }
}
