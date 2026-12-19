import 'package:equatable/equatable.dart';

class Category extends Equatable {
  const Category({
    required this.id,
    required this.name,
    required this.description,
    required this.iconKey,
    required this.colorValue,
    this.order = 0,
  });

  final String id;
  final String name;
  final String description;

  final String iconKey;

  final int colorValue;
  final int order;

  @override
  List<Object?> get props => [
    id,
    name,
    description,
    iconKey,
    colorValue,
    order,
  ];
}
