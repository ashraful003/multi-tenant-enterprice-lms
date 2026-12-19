import '../../core/errors/error_handler.dart';
import '../../domain/entities/organization.dart';
import '../../domain/repositories/organization_repository.dart';
import '../datasources/local/organization_local_data_source.dart';
import '../datasources/remote/api_client.dart';
import '../models/organization_model.dart';

/// The list of organizations and each person's membership come from the server. An organization's join code is
/// a secret the organization's admin hands out, so the list never contains it: you join by typing it in.
class OrganizationRepositoryImpl implements OrganizationRepository {
  OrganizationRepositoryImpl(this._local, this._api);

  final OrganizationLocalDataSource _local;
  final ApiClient _api;

  @override
  Future<List<Organization>> getOrganizations() => guardStorage(() async {
    try {
      final response = await _api.get('/organizations/directory', auth: false);
      final items = response is List
          ? response
          : (response is Map ? (response['items'] ?? response['data']) : null)
                    as List? ??
                const [];
      final list = <OrganizationModel>[];
      for (final raw in items) {
        if (raw is Map<String, dynamic>) {
          list.add(_fromServer(raw, list.length));
        }
      }
      if (list.isNotEmpty) await _local.putAll(list);
      return list;
    } on ApiException {
      return _local.getAll();
    }
  });

  @override
  Future<Organization?> getOrganizationById(String id) =>
      guardStorage(() async {
        final list = await getOrganizations();
        return list.where((o) => o.id == id).firstOrNull ?? _local.get(id);
      });

  /// Joins the organization that owns [code] (the server checks the code and the free seats) and returns it.
  @override
  Future<Organization?> findByCode(String code) => guardApi(() async {
    try {
      final data = await _api.post(
        '/me/organization',
        body: {'code': code.trim()},
      );
      final org = (data is Map ? data['organization'] : null) as Map?;
      if (org == null) return null;
      // the sign-in carries the organization, so ask for a fresh one
      await _api.renewTokens();
      final saved = _fromServer(org.cast<String, dynamic>(), 0);
      await _local.putAll([saved]);
      return saved;
    } on ApiException catch (e) {
      if (e.code == 'INVALID_JOIN_CODE') return null;
      rethrow;
    }
  });

  @override
  Future<Organization?> currentOrganization() => guardApi(() async {
    final data = await _api.get('/me/organization');
    final org = (data is Map ? data['organization'] : null) as Map?;
    return org == null ? null : _fromServer(org.cast<String, dynamic>(), 0);
  });

  OrganizationModel _fromServer(Map<String, dynamic> raw, int order) {
    final color = int.tryParse(
      (raw['primaryColor']?.toString() ?? '').replaceFirst('#', ''),
      radix: 16,
    );
    return OrganizationModel(
      id: raw['id']?.toString() ?? 'org_$order',
      name: raw['name']?.toString() ?? '',
      tagline:
          raw['address']?.toString() ??
          raw['contactEmail']?.toString() ??
          'Enterprise Learning Tenant',
      code: '',
      iconKey: 'business',
      colorValue: color == null ? 0xFF1D4ED8 : (0xFF000000 | color),
      order: order,
    );
  }
}
