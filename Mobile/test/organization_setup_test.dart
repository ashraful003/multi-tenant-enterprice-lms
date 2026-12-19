import 'package:flutter_test/flutter_test.dart';
import 'package:proshikhon/core/errors/failures.dart';
import 'package:proshikhon/domain/entities/organization.dart';
import 'package:proshikhon/domain/entities/user.dart';
import 'package:proshikhon/domain/repositories/auth_repository.dart';
import 'package:proshikhon/domain/repositories/organization_repository.dart';
import 'package:proshikhon/domain/usecases/organization_usecases.dart';

const _all = [
  Organization(
    id: 'org-brac',
    name: 'BRAC Enterprises',
    tagline: 'Learning for every team',
    code: '',
    iconKey: 'business',
    colorValue: 0xFF1D4ED8,
  ),
  Organization(
    id: 'org-carewell',
    name: 'CareWell Hospitals',
    tagline: 'A healthier tomorrow',
    code: '',
    iconKey: 'business',
    colorValue: 0xFF16A34A,
    order: 1,
  ),
  Organization(
    id: 'org-greenfield',
    name: 'GreenField Textiles Ltd.',
    tagline: 'Sustainable fabric',
    code: '',
    iconKey: 'business',
    colorValue: 0xFF0EA5E9,
    order: 2,
  ),
];

/// Stands in for the server: it knows the join codes (the phone never does) and who has joined.
class _Orgs implements OrganizationRepository {
  _Orgs();

  static const codes = {'DESHIT7K': 'org-brac', 'GREEN2PQ': 'org-greenfield'};
  Organization? joined;

  @override
  Future<List<Organization>> getOrganizations() async => [..._all];

  @override
  Future<Organization?> getOrganizationById(String id) async =>
      _all.where((o) => o.id == id).firstOrNull;

  @override
  Future<Organization?> findByCode(String code) async {
    final id = codes[code.trim().toUpperCase()];
    if (id == null) return null;
    return joined = _all.firstWhere((o) => o.id == id);
  }

  @override
  Future<Organization?> currentOrganization() async => joined;
}

class _Auth implements AuthRepository {
  AppUser? saved;

  @override
  Future<AppUser> updateProfile(AppUser user) async => saved = user;

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

void main() {
  final newUser = AppUser(
    id: 'u1',
    fullName: 'New Learner',
    email: 'new@example.com',
    phone: '01712345678',
    passwordHash: '',
    createdAt: DateTime(2026),
  );

  test('a freshly registered user has not completed setup', () {
    expect(newUser.hasOrganization, isFalse);
    expect(
      newUser.copyWith(organizationId: 'org-brac').hasOrganization,
      isTrue,
    );
  });

  test('search filters by name and tagline', () {
    expect(GetOrganizations.filter(_all, '').length, _all.length);
    expect(
      GetOrganizations.filter(_all, 'brac').single.name,
      'BRAC Enterprises',
    );
    expect(
      GetOrganizations.filter(_all, 'healthier').single.id,
      'org-carewell',
    );
  });

  test('the join code is matched case-insensitively and an unknown code is refused', () async {
    final find = FindOrganizationByCode(_Orgs());
    expect((await find(' deshit7k ')).name, 'BRAC Enterprises');
    expect(() => find('NOPE'), throwsA(isA<NotFoundFailure>()));
    expect(() => find('  '), throwsA(isA<ValidationFailure>()));
  });

  test('joining with the code completes setup on the user', () async {
    final orgs = _Orgs();
    await FindOrganizationByCode(orgs)('GREEN2PQ');
    final auth = _Auth();
    final updated = await JoinOrganization(orgs, auth)(
      user: newUser,
      organizationId: 'org-greenfield',
    );
    expect(updated.hasOrganization, isTrue);
    expect(updated.organization, 'GreenField Textiles Ltd.');
    expect(auth.saved?.organizationId, 'org-greenfield');
  });

  test(
    'picking an organization from the list is not enough without its code',
    () async {
      final auth = _Auth();
      await expectLater(
        JoinOrganization(_Orgs(), auth)(
          user: newUser,
          organizationId: 'org-carewell',
        ),
        throwsA(isA<ValidationFailure>()),
      );
      expect(auth.saved, isNull);
    },
  );

  test('a code for one organization does not let you into another', () async {
    final orgs = _Orgs();
    await FindOrganizationByCode(orgs)('DESHIT7K');
    final auth = _Auth();
    await expectLater(
      JoinOrganization(orgs, auth)(
        user: newUser,
        organizationId: 'org-carewell',
      ),
      throwsA(isA<ValidationFailure>()),
    );
    expect(auth.saved, isNull);
  });
}
