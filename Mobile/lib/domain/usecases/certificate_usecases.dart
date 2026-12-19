import '../../core/errors/failures.dart';
import '../entities/certificate.dart';
import '../repositories/certificate_repository.dart';

class GetCertificates {
  const GetCertificates(this._repo);
  final CertificateRepository _repo;

  Future<List<Certificate>> call(String userId) async {
    final list = await _repo.getCertificates(userId);
    list.sort((a, b) => b.issuedAt.compareTo(a.issuedAt));
    return list;
  }
}

class GetCertificateById {
  const GetCertificateById(this._repo);
  final CertificateRepository _repo;

  Future<Certificate> call(String id) async {
    final cert = await _repo.getCertificateById(id);
    if (cert == null) {
      throw const NotFoundFailure('This certificate could not be found.');
    }
    return cert;
  }
}

class GetCertificateForCourse {
  const GetCertificateForCourse(this._repo);
  final CertificateRepository _repo;

  Future<Certificate?> call(String userId, String courseId) =>
      _repo.getCertificateForCourse(userId, courseId);
}

enum CertificateAction { downloaded, shared }

class RecordCertificateAction {
  const RecordCertificateAction(this._repo);
  final CertificateRepository _repo;

  Future<Certificate> call(
    Certificate certificate,
    CertificateAction action, {
    DateTime? at,
  }) async {
    final now = at ?? DateTime.now();
    final updated = switch (action) {
      CertificateAction.downloaded => certificate.copyWith(downloadedAt: now),
      CertificateAction.shared => certificate.copyWith(sharedAt: now),
    };
    await _repo.saveCertificate(updated);
    return updated;
  }
}
