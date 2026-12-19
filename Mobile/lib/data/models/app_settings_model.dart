import 'package:hive/hive.dart';

import '../../core/constants/app_constants.dart';
import '../../domain/entities/app_settings.dart';
import 'hive_fields.dart';

class AppSettingsModel extends LearningPreferences {
  const AppSettingsModel({
    super.autoPlayNextLesson,
    super.downloadOverWifiOnly,
    super.emailNotifications,
    super.courseReminders,
    super.productUpdates,
    super.courseRecommendations,
    super.dailyGoalMinutes,
    super.autoDeleteWatchedOffline,
    super.textScalePercent,
    super.progressUpdates,
  });

  factory AppSettingsModel.fromEntity(LearningPreferences p) =>
      AppSettingsModel(
        autoPlayNextLesson: p.autoPlayNextLesson,
        downloadOverWifiOnly: p.downloadOverWifiOnly,
        emailNotifications: p.emailNotifications,
        courseReminders: p.courseReminders,
        productUpdates: p.productUpdates,
        courseRecommendations: p.courseRecommendations,
        dailyGoalMinutes: p.dailyGoalMinutes,
        autoDeleteWatchedOffline: p.autoDeleteWatchedOffline,
        textScalePercent: p.textScalePercent,
        progressUpdates: p.progressUpdates,
      );
}

class AppSettingsModelAdapter extends TypeAdapter<AppSettingsModel> {
  @override
  final int typeId = HiveTypeIds.appSettings;

  @override
  AppSettingsModel read(BinaryReader reader) {
    final f = reader.readFields();
    return AppSettingsModel(
      autoPlayNextLesson: f.boolean(0, true),
      downloadOverWifiOnly: f.boolean(1, true),
      emailNotifications: f.boolean(2, true),
      courseReminders: f.boolean(3, true),
      productUpdates: f.boolean(4),
      courseRecommendations: f.boolean(5, true),
      dailyGoalMinutes: f.integer(6, 20),
      autoDeleteWatchedOffline: f.boolean(7),
      textScalePercent: f.integer(8, 100),
      progressUpdates: f.boolean(9, true),
    );
  }

  @override
  void write(BinaryWriter writer, AppSettingsModel s) {
    writer.writeFields({
      0: s.autoPlayNextLesson,
      1: s.downloadOverWifiOnly,
      2: s.emailNotifications,
      3: s.courseReminders,
      4: s.productUpdates,
      5: s.courseRecommendations,
      6: s.dailyGoalMinutes,
      7: s.autoDeleteWatchedOffline,
      8: s.textScalePercent,
      9: s.progressUpdates,
    });
  }
}
