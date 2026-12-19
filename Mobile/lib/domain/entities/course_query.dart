import 'package:equatable/equatable.dart';

import 'course.dart';

enum CourseSort { popular, rating, newest, titleAZ, shortest }

extension CourseSortX on CourseSort {
  String get label => switch (this) {
    CourseSort.popular => 'Most Popular',
    CourseSort.rating => 'Highest Rated',
    CourseSort.newest => 'Newest',
    CourseSort.titleAZ => 'Title (A–Z)',
    CourseSort.shortest => 'Shortest First',
  };
}

class CourseQuery extends Equatable {
  const CourseQuery({
    this.search = '',
    this.categoryId,
    this.difficulty,
    this.sort = CourseSort.popular,
  });

  final String search;
  final String? categoryId;
  final Difficulty? difficulty;
  final CourseSort sort;

  bool get hasFilters =>
      search.isNotEmpty || categoryId != null || difficulty != null;

  CourseQuery copyWith({
    String? search,
    String? Function()? categoryId,
    Difficulty? Function()? difficulty,
    CourseSort? sort,
  }) {
    return CourseQuery(
      search: search ?? this.search,
      categoryId: categoryId != null ? categoryId() : this.categoryId,
      difficulty: difficulty != null ? difficulty() : this.difficulty,
      sort: sort ?? this.sort,
    );
  }

  @override
  List<Object?> get props => [search, categoryId, difficulty, sort];
}
