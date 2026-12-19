import 'package:hive/hive.dart';

import '../../core/constants/app_constants.dart';
import '../../domain/entities/offline_download.dart';
import 'hive_fields.dart';

class OfflineDownloadModel extends OfflineDownload {
  const OfflineDownloadModel({
    required super.id,
    required super.userId,
    required super.courseId,
    required super.sizeMb,
    required super.startedAt,
    super.progress,
    super.paused,
    super.completedAt,
    super.lastOpenedAt,
  });

  factory OfflineDownloadModel.fromEntity(OfflineDownload d) =>
      d is OfflineDownloadModel
      ? d
      : OfflineDownloadModel(
          id: d.id,
          userId: d.userId,
          courseId: d.courseId,
          sizeMb: d.sizeMb,
          startedAt: d.startedAt,
          progress: d.progress,
          paused: d.paused,
          completedAt: d.completedAt,
          lastOpenedAt: d.lastOpenedAt,
        );
}

class OfflineDownloadModelAdapter extends TypeAdapter<OfflineDownloadModel> {
  @override
  final int typeId = HiveTypeIds.offlineDownload;

  @override
  OfflineDownloadModel read(BinaryReader reader) {
    final f = reader.readFields();
    return OfflineDownloadModel(
      id: f.str(0),
      userId: f.str(1),
      courseId: f.str(2),
      sizeMb: f.integer(3),
      progress: f.dbl(4),
      paused: f.boolean(5),
      startedAt: f.date(6),
      completedAt: f.dateOrNull(7),
      lastOpenedAt: f.dateOrNull(8),
    );
  }

  @override
  void write(BinaryWriter writer, OfflineDownloadModel d) {
    writer.writeFields({
      0: d.id,
      1: d.userId,
      2: d.courseId,
      3: d.sizeMb,
      4: d.progress,
      5: d.paused,
      6: d.startedAt,
      7: d.completedAt,
      8: d.lastOpenedAt,
    });
  }
}
