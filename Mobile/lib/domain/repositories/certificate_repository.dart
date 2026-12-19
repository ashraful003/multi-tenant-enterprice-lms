import '../entities/certificate.dart';

abstract class CertificateRepository {
  Future<List<Certificate>> getCertificates(String userId);
  Future<Certificate?> getCertificateById(String id);
  Future<Certificate?> getCertificateForCourse(String userId, String courseId);
  Future<void> saveCertificate(Certificate certificate);
}
