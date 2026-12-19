import 'package:flutter_test/flutter_test.dart';
import 'package:proshikhon/domain/entities/learning_activity.dart';

void main() {
  final today = DateTime(2026, 9, 24, 15);
  DateTime d(int day) => DateTime(2026, 9, day);

  test('streak counts back from today', () {
    final a = LearningActivity({d(22): 60, d(23): 60, d(24): 60, d(20): 60});
    expect(a.streak(today), 3);
  });

  test('streak survives until today is learned', () {
    final a = LearningActivity({d(22): 60, d(23): 60});
    expect(a.streak(today), 2);
    expect(const LearningActivity.empty().streak(today), 0);
  });

  test('week runs Monday to Sunday and sums its days', () {
    final week = LearningActivity.weekOf(today);
    expect(week.first, d(21));
    expect(week.last, d(27));
    final a = LearningActivity({d(20): 100, d(21): 60, d(24): 40});
    expect(a.weekSeconds(today), 100);
    expect(a.secondsSince(d(21)), 100);
    expect(a.secondsSince(null), 200);
  });
}
