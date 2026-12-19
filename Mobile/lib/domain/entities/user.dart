import 'dart:typed_data';

import 'package:equatable/equatable.dart';

enum UserRole { learner, instructor, admin }

extension UserRoleX on UserRole {
  String get label => switch (this) {
    UserRole.learner => 'Learner',
    UserRole.instructor => 'Instructor',
    UserRole.admin => 'Administrator',
  };
}

class AppUser extends Equatable {
  const AppUser({
    required this.id,
    required this.fullName,
    required this.email,
    required this.phone,
    required this.passwordHash,
    required this.createdAt,
    this.role = UserRole.learner,
    this.organization = 'Proshikhon Learning Platform',
    this.department = '',
    this.jobTitle = '',
    this.location = 'Dhaka, Bangladesh',
    this.bio = '',
    this.avatarColorIndex = 0,
    this.organizationId,
    this.employeeId = '',
    this.photo,
  });

  final String id;
  final String fullName;
  final String email;
  final String phone;

  final String passwordHash;
  final DateTime createdAt;
  final UserRole role;
  final String organization;
  final String department;
  final String jobTitle;
  final String location;
  final String bio;
  final int avatarColorIndex;

  final String? organizationId;

  final String employeeId;

  final Uint8List? photo;

  bool get hasOrganization => organizationId != null;

  AppUser copyWith({
    String? fullName,
    String? email,
    String? phone,
    String? passwordHash,
    UserRole? role,
    String? organization,
    String? department,
    String? jobTitle,
    String? location,
    String? bio,
    int? avatarColorIndex,
    String? organizationId,
    String? employeeId,
    Uint8List? photo,
    bool removePhoto = false,
  }) {
    return AppUser(
      id: id,
      createdAt: createdAt,
      fullName: fullName ?? this.fullName,
      email: email ?? this.email,
      phone: phone ?? this.phone,
      passwordHash: passwordHash ?? this.passwordHash,
      role: role ?? this.role,
      organization: organization ?? this.organization,
      department: department ?? this.department,
      jobTitle: jobTitle ?? this.jobTitle,
      location: location ?? this.location,
      bio: bio ?? this.bio,
      avatarColorIndex: avatarColorIndex ?? this.avatarColorIndex,
      organizationId: organizationId ?? this.organizationId,
      employeeId: employeeId ?? this.employeeId,
      photo: removePhoto ? null : (photo ?? this.photo),
    );
  }

  @override
  List<Object?> get props => [
    id,
    fullName,
    email,
    phone,
    passwordHash,
    createdAt,
    role,
    organization,
    department,
    jobTitle,
    location,
    bio,
    avatarColorIndex,
    organizationId,
    employeeId,
    photo,
  ];
}
