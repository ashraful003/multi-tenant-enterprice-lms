import '../../../domain/entities/course.dart';
import '../../../domain/entities/lesson.dart';
import '../../models/category_model.dart';
import '../../models/course_model.dart';
import '../../models/lesson_model.dart';
import 'api_client.dart';

class CourseRemoteDataSource {
  CourseRemoteDataSource(this._client);

  final ApiClient _client;

  Future<List<CategoryModel>> getCategories() async {
    final response = await _client.get(
      '/courses/categories',
      queryParams: _website,
    );
    List rawList = [];
    if (response is List) {
      rawList = response;
    } else if (response is Map<String, dynamic>) {
      if (response['data'] is List) {
        rawList = response['data'];
      } else if (response['items'] is List) {
        rawList = response['items'];
      } else if (response['categories'] is List) {
        rawList = response['categories'];
      }
    }

    if (rawList.isNotEmpty) {
      final list = <CategoryModel>[];
      var order = 0;
      for (final item in rawList) {
        if (item is Map<String, dynamic>) {
          list.add(
            CategoryModel(
              id: item['slug'] ?? item['id'] ?? 'cat_$order',
              name: item['name'] ?? '',
              description: item['description'] ?? '',
              iconKey: item['icon'] ?? 'code',
              colorValue: _categoryColor(item['slug'] ?? ''),
              order: order++,
            ),
          );
        }
      }
      return list;
    }
    return [];
  }

  static const _pageSize = 100;

  /// The phone lists the courses the website offers.
  static const _website = {'catalogue': 'web'};

  static List<String> _strings(Object? list) =>
      list is List ? [for (final e in list) if (e != null && '$e'.isNotEmpty) '$e'] : const [];

  static String _text(Object? value) => value is String ? value.trim() : '';

  /// A lesson's article (paragraphs, headings, take-aways, code and tables) as readable text.
  static String _article(Object? blocks) {
    if (blocks is! List) return '';
    final parts = <String>[];
    for (final block in blocks) {
      if (block is! Map) continue;
      final text = _text(block['text']);
      switch (block['type']) {
        case 'takeaway':
          parts.add([_text(block['title']), text].where((s) => s.isNotEmpty).join('\n'));
        case 'code':
          parts.add(_strings(block['lines']).join('\n'));
        case 'table':
          parts.add([
            _strings(block['head']).join(' | '),
            for (final row in block['rows'] is List ? block['rows'] as List : const [])
              _strings(row).join(' | '),
          ].join('\n'));
        default:
          parts.add(text);
      }
    }
    return parts.where((s) => s.isNotEmpty).join('\n\n');
  }

  Future<({List<CourseModel> courses, List<LessonModel> lessons})> getCourses() async {
    final coursesList = <CourseModel>[];
    final lessonsList = <LessonModel>[];

    final items = <dynamic>[];
    for (var page = 1; ; page++) {
      // without include=curriculum the list only counts the modules, and every course has no lessons
      final response = await _client.get(
        '/courses',
        queryParams: {..._website, 'include': 'curriculum', 'limit': '$_pageSize', 'page': '$page'},
      );
      List batch = [];
      if (response is List) {
        batch = response;
      } else if (response is Map<String, dynamic>) {
        if (response['data'] is List) {
          batch = response['data'];
        } else if (response['courses'] is List) {
          batch = response['courses'];
        } else if (response['items'] is List) {
          batch = response['items'];
        }
      }
      items.addAll(batch);
      if (batch.length < _pageSize) break;
    }

    for (final raw in items) {
      if (raw is! Map<String, dynamic>) continue;

      final courseId = raw['slug'] ?? raw['id'] ?? '';
      final category = raw['category'];
      final categoryId = category is Map ? (category['slug'] ?? category['id'] ?? 'tech') : 'tech';
      final instructor = raw['instructor'];
      final instructorName = _text(raw['instructorName']).isNotEmpty
          ? _text(raw['instructorName'])
          : (instructor is Map ? _text(instructor['fullName']) : '');

      final modules = raw['modules'] as List? ?? [];
      final lessonIds = <String>[];
      var order = 0;

      for (final m in modules) {
        if (m is! Map<String, dynamic>) continue;
        final sectionTitle = m['title'] ?? 'Module ${m['moduleNumber'] ?? 1}';
        final lessons = m['lessons'] as List? ?? [];

        for (final l in lessons) {
          if (l is! Map<String, dynamic>) continue;
          order++;
          final lId = l['id'] ?? '${courseId}_l$order';
          lessonIds.add(lId);

          final kindStr = (l['kind'] ?? 'VIDEO').toString().toUpperCase();
          // no quiz questions come with the list, so a quiz lesson is one to read, not an empty quiz
          final type = kindStr == 'VIDEO' || kindStr == 'AUDIO'
              ? LessonType.video
              : LessonType.reading;

          final subtitle = _text(l['subtitle']);
          final about = _text(l['about']);
          final article = _article(l['articleJson']);
          final objectives = _strings(l['objectivesJson']);
          lessonsList.add(
            LessonModel(
              id: lId,
              courseId: courseId,
              section: sectionTitle,
              order: order,
              title: l['title'] ?? 'Lesson $order',
              description: subtitle.isNotEmpty ? subtitle : about,
              content: article.isNotEmpty ? article : about,
              type: type,
              durationSeconds: ((l['durationMinutes'] ?? 15) as num).toInt() * 60,
              keyPoints: objectives.isNotEmpty ? objectives : _strings(l['topicsJson']),
            ),
          );
        }
      }

      final levelStr = (raw['level'] ?? 'BEGINNER').toString().toUpperCase();
      final difficulty = levelStr.contains('ADV')
          ? Difficulty.advanced
          : levelStr.contains('INTER')
              ? Difficulty.intermediate
              : Difficulty.beginner;

      coursesList.add(
        CourseModel(
          id: courseId,
          title: raw['title'] ?? '',
          subtitle: raw['subtitle'] ?? '',
          description: raw['about'] ?? raw['summary'] ?? '',
          instructor: instructorName,
          instructorTitle: '',
          categoryId: categoryId,
          image: _artFor(_text(raw['coverArt']), category is Map ? _text(category['name']) : ''),
          durationMinutes: (((raw['hours'] ?? 6) as num) * 60).round(),
          difficulty: difficulty,
          rating: ((raw['rating'] ?? 0) as num).toDouble(),
          ratingCount: ((raw['reviewsCount'] ?? 0) as num).toInt(),
          learnersCount: ((raw['enrolledLearners'] ?? 0) as num).toInt(),
          lessonIds: lessonIds,
          learningOutcomes: _strings(raw['learnObjectivesJson']),
          targetAudience: _strings(raw['requirementsJson']),
          createdAt: DateTime.tryParse(_text(raw['createdAt'])) ?? DateTime.now(),
          tags: [categoryId],
          // the ones the website recommends
          isFeatured: raw['isRecommended'] == true,
          isPopular: true,
          hasCertificate: true,
        ),
      );
    }

    return (courses: coursesList, lessons: lessonsList);
  }

  static int _categoryColor(String slug) {
    if (slug.contains('web')) return 0xFF0EA5E9;
    if (slug.contains('program') || slug.contains('python')) return 0xFF16A34A;
    if (slug.contains('ai') || slug.contains('data')) return 0xFF7C3AED;
    if (slug.contains('cloud') || slug.contains('devops')) return 0xFF0891B2;
    if (slug.contains('ui') || slug.contains('design')) return 0xFFEC4899;
    if (slug.contains('cyber') || slug.contains('security')) return 0xFFE5484D;
    if (slug.contains('leadership') || slug.contains('agile')) return 0xFFF59E0B;
    if (slug.contains('mobile') || slug.contains('flutter')) return 0xFF2563EB;
    return 0xFF2563EB;
  }

  /// Which of the app's drawn course artworks to use (see CourseVisuals), from the website's cover and
  /// category; anything else gets the general one.
  static String _artFor(String cover, String category) {
    final byCover = {
      'python': 'python',
      'database': 'sql',
      'uiux': 'figma',
      'dsa': 'dsa',
      'webdesign': 'html',
    }[cover];
    if (byCover != null) return byCover;
    final name = category.toLowerCase();
    // 'webdev' is also the website's cover when none was chosen, so the category decides then
    if (cover == 'webdev' && (name.contains('web') || name.contains('tech') || name.contains('program'))) {
      return 'html';
    }
    if (name.contains('design')) return 'figma';
    if (name.contains('data')) return 'sql';
    if (name.contains('business') || name.contains('personal')) return 'communication';
    return '';
  }
}
