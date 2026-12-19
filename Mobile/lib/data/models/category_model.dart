import 'package:hive/hive.dart';

import '../../core/constants/app_constants.dart';
import '../../domain/entities/category.dart';
import 'hive_fields.dart';

class CategoryModel extends Category {
  const CategoryModel({
    required super.id,
    required super.name,
    required super.description,
    required super.iconKey,
    required super.colorValue,
    super.order,
  });

  factory CategoryModel.fromEntity(Category c) => c is CategoryModel
      ? c
      : CategoryModel(
          id: c.id,
          name: c.name,
          description: c.description,
          iconKey: c.iconKey,
          colorValue: c.colorValue,
          order: c.order,
        );
}

class CategoryModelAdapter extends TypeAdapter<CategoryModel> {
  @override
  final int typeId = HiveTypeIds.category;

  @override
  CategoryModel read(BinaryReader reader) {
    final f = reader.readFields();
    return CategoryModel(
      id: f.str(0),
      name: f.str(1),
      description: f.str(2),
      iconKey: f.str(3),
      colorValue: f.integer(4),
      order: f.integer(5),
    );
  }

  @override
  void write(BinaryWriter writer, CategoryModel c) {
    writer.writeFields({
      0: c.id,
      1: c.name,
      2: c.description,
      3: c.iconKey,
      4: c.colorValue,
      5: c.order,
    });
  }
}
