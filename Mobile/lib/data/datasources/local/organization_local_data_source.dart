import '../../../core/errors/exceptions.dart';
import '../../models/organization_model.dart';
import 'hive_database.dart';

class OrganizationLocalDataSource {
  OrganizationLocalDataSource(this._db);

  final HiveDatabase _db;

  List<OrganizationModel> getAll() => _db.organizations.values.toList();

  OrganizationModel? get(String id) => _db.organizations.get(id);

  OrganizationModel? findByCode(String code) {
    final c = code.trim().toUpperCase();
    return _db.organizations.values
        .where((o) => o.code.toUpperCase() == c)
        .firstOrNull;
  }

  bool get isEmpty => _db.organizations.isEmpty;

  Future<void> putAll(List<OrganizationModel> list) async {
    try {
      await _db.organizations.putAll({for (final o in list) o.id: o});
    } catch (e) {
      throw LocalStorageException('Could not save organizations.', e);
    }
  }
}
