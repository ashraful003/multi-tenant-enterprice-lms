import 'package:equatable/equatable.dart';

class Organization extends Equatable {
  const Organization({
    required this.id,
    required this.name,
    required this.tagline,
    required this.code,
    required this.iconKey,
    required this.colorValue,
    this.order = 0,
  });

  final String id;
  final String name;
  final String tagline;

  final String code;

  final String iconKey;

  final int colorValue;
  final int order;

  @override
  List<Object?> get props => [
    id,
    name,
    tagline,
    code,
    iconKey,
    colorValue,
    order,
  ];
}
