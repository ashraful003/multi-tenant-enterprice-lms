import '../entities/organization.dart';

abstract class OrganizationRepository {
  Future<List<Organization>> getOrganizations();
  Future<Organization?> getOrganizationById(String id);

  /// Joins the organization that owns this join code. Null when no organization has that code.
  Future<Organization?> findByCode(String code);

  /// The organization this person belongs to on the server, or null when they have not joined one.
  Future<Organization?> currentOrganization();
}
