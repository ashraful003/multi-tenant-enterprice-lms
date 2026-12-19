import '../../core/errors/failures.dart';
import '../entities/organization.dart';
import '../entities/user.dart';
import '../repositories/auth_repository.dart';
import '../repositories/organization_repository.dart';

class GetOrganizations {
  const GetOrganizations(this._repo);
  final OrganizationRepository _repo;

  Future<List<Organization>> call() async {
    final list = await _repo.getOrganizations();
    list.sort((a, b) => a.order.compareTo(b.order));
    return list;
  }

  static List<Organization> filter(List<Organization> all, String query) {
    final q = query.trim().toLowerCase();
    if (q.isEmpty) return all;
    return all
        .where(
          (o) =>
              o.name.toLowerCase().contains(q) ||
              o.tagline.toLowerCase().contains(q),
        )
        .toList();
  }
}

class FindOrganizationByCode {
  const FindOrganizationByCode(this._repo);
  final OrganizationRepository _repo;

  Future<Organization> call(String code) async {
    final trimmed = code.trim();
    if (trimmed.isEmpty) {
      throw const ValidationFailure('Enter your organization code.');
    }
    final org = await _repo.findByCode(trimmed);
    if (org == null) {
      throw const NotFoundFailure(
        'No organization matches this code. Please check with your admin.',
      );
    }
    return org;
  }
}

class JoinOrganization {
  const JoinOrganization(this._orgs, this._auth);
  final OrganizationRepository _orgs;
  final AuthRepository _auth;

  Future<AppUser> call({
    required AppUser user,
    required String organizationId,
  }) async {
    final org = await _orgs.getOrganizationById(organizationId);
    if (org == null) {
      throw const NotFoundFailure('This organization is no longer available.');
    }
    // the server only lets someone in with the organization's code, which is entered before this step
    final joined = await _orgs.currentOrganization();
    if (joined == null || joined.id != org.id) {
      throw ValidationFailure(
        'Enter the organization code you received to join ${org.name}.',
      );
    }
    return _auth.updateProfile(
      user.copyWith(organizationId: joined.id, organization: joined.name),
    );
  }
}
