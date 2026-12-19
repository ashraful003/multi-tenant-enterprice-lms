import 'package:hive/hive.dart';

import '../../core/constants/app_constants.dart';
import '../../domain/entities/certificate.dart';
import 'hive_fields.dart';

class CertificateModel extends Certificate {
  const CertificateModel({
    required super.id,
    required super.userId,
    required super.courseId,
    required super.courseTitle,
    required super.courseSubtitle,
    required super.recipientName,
    required super.instructor,
    required super.credentialId,
    required super.issuedAt,
    required super.durationMinutes,
    super.score,
    super.downloadedAt,
    super.sharedAt,
  });

  factory CertificateModel.fromEntity(Certificate c) => c is CertificateModel
      ? c
      : CertificateModel(
          id: c.id,
          userId: c.userId,
          courseId: c.courseId,
          courseTitle: c.courseTitle,
          courseSubtitle: c.courseSubtitle,
          recipientName: c.recipientName,
          instructor: c.instructor,
          credentialId: c.credentialId,
          issuedAt: c.issuedAt,
          durationMinutes: c.durationMinutes,
          score: c.score,
          downloadedAt: c.downloadedAt,
          sharedAt: c.sharedAt,
        );
}

class CertificateModelAdapter extends TypeAdapter<CertificateModel> {
  @override
  final int typeId = HiveTypeIds.certificate;

  @override
  CertificateModel read(BinaryReader reader) {
    final f = reader.readFields();
    return CertificateModel(
      id: f.str(0),
      userId: f.str(1),
      courseId: f.str(2),
      courseTitle: f.str(3),
      courseSubtitle: f.str(4),
      recipientName: f.str(5),
      instructor: f.str(6),
      credentialId: f.str(7),
      issuedAt: f.date(8),
      durationMinutes: f.integer(9),
      score: f[10] as int?,
      downloadedAt: f.dateOrNull(11),
      sharedAt: f.dateOrNull(12),
    );
  }

  @override
  void write(BinaryWriter writer, CertificateModel c) {
    writer.writeFields({
      0: c.id,
      1: c.userId,
      2: c.courseId,
      3: c.courseTitle,
      4: c.courseSubtitle,
      5: c.recipientName,
      6: c.instructor,
      7: c.credentialId,
      8: c.issuedAt,
      9: c.durationMinutes,
      10: c.score,
      11: c.downloadedAt,
      12: c.sharedAt,
    });
  }
}
