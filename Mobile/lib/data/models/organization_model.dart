import 'package:hive/hive.dart';

import '../../core/constants/app_constants.dart';
import '../../domain/entities/organization.dart';
import 'hive_fields.dart';

class OrganizationModel extends Organization {
  const OrganizationModel({
    required super.id,
    required super.name,
    required super.tagline,
    required super.code,
    required super.iconKey,
    required super.colorValue,
    super.order,
  });
}

class OrganizationModelAdapter extends TypeAdapter<OrganizationModel> {
  @override
  final int typeId = HiveTypeIds.organization;

  @override
  OrganizationModel read(BinaryReader reader) {
    final f = reader.readFields();
    return OrganizationModel(
      id: f.str(0),
      name: f.str(1),
      tagline: f.str(2),
      code: f.str(3),
      iconKey: f.str(4),
      colorValue: f.integer(5),
      order: f.integer(6),
    );
  }

  @override
  void write(BinaryWriter writer, OrganizationModel o) {
    writer.writeFields({
      0: o.id,
      1: o.name,
      2: o.tagline,
      3: o.code,
      4: o.iconKey,
      5: o.colorValue,
      6: o.order,
    });
  }
}
