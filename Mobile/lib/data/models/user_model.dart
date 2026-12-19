import 'dart:typed_data';

import 'package:hive/hive.dart';

import '../../core/constants/app_constants.dart';
import '../../domain/entities/user.dart';
import 'hive_fields.dart';

class UserModel extends AppUser {
  const UserModel({
    required super.id,
    required super.fullName,
    required super.email,
    required super.phone,
    required super.passwordHash,
    required super.createdAt,
    super.role,
    super.organization,
    super.department,
    super.jobTitle,
    super.location,
    super.bio,
    super.avatarColorIndex,
    super.organizationId,
    super.employeeId,
    super.photo,
  });

  factory UserModel.fromEntity(AppUser u) => u is UserModel
      ? u
      : UserModel(
          id: u.id,
          fullName: u.fullName,
          email: u.email,
          phone: u.phone,
          passwordHash: u.passwordHash,
          createdAt: u.createdAt,
          role: u.role,
          organization: u.organization,
          department: u.department,
          jobTitle: u.jobTitle,
          location: u.location,
          bio: u.bio,
          avatarColorIndex: u.avatarColorIndex,
          organizationId: u.organizationId,
          employeeId: u.employeeId,
          photo: u.photo,
        );
}

class UserModelAdapter extends TypeAdapter<UserModel> {
  @override
  final int typeId = HiveTypeIds.user;

  @override
  UserModel read(BinaryReader reader) {
    final f = reader.readFields();
    final roleIndex = f.integer(6).clamp(0, UserRole.values.length - 1);
    return UserModel(
      id: f.str(0),
      fullName: f.str(1),
      email: f.str(2),
      phone: f.str(3),
      passwordHash: f.str(4),
      createdAt: f.date(5),
      role: UserRole.values[roleIndex],
      organization: f.str(7),
      department: f.str(8),
      jobTitle: f.str(9),
      location: f.str(10),
      bio: f.str(11),
      avatarColorIndex: f.integer(12),
      organizationId: f.strOrNull(13),
      employeeId: f.str(14),
      photo: f[15] as Uint8List?,
    );
  }

  @override
  void write(BinaryWriter writer, UserModel u) {
    writer.writeFields({
      0: u.id,
      1: u.fullName,
      2: u.email,
      3: u.phone,
      4: u.passwordHash,
      5: u.createdAt,
      6: u.role.index,
      7: u.organization,
      8: u.department,
      9: u.jobTitle,
      10: u.location,
      11: u.bio,
      12: u.avatarColorIndex,
      13: u.organizationId,
      14: u.employeeId,
      15: u.photo,
    });
  }
}
