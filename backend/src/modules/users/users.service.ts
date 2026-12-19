import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { PlatformPrismaService } from '../../database/tenant-db';
import { UpdateProfileDto, UpdateAccountSettingsDto, QueryUsersDto } from './users.dto';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService,
    private platform: PlatformPrismaService,) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        accountSetting: true,
        userRoles: { include: { role: true } },
        memberships: { include: { organization: true, department: true } },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      avatarUrl: user.avatarUrl,
      dateOfBirth: user.dateOfBirth,
      gender: user.gender,
      location: user.location,
      bio: user.bio,
      education: user.educationJson,
      skills: user.skillsJson,
      interests: user.interestsJson,
      socialLinks: user.socialLinksJson,
      status: user.status,
      roles: user.userRoles.map((ur) => ur.role.name),
      memberships: user.memberships.map((m) => ({
        organizationId: m.organizationId,
        organizationName: m.organization.name,
        role: m.role,
        departmentName: m.department?.name || null,
      })),
      settings: user.accountSetting,
      createdAt: user.createdAt,
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        fullName: dto.fullName,
        phone: dto.phone,
        avatarUrl: dto.avatarUrl,
        dateOfBirth: dto.dateOfBirth,
        gender: dto.gender,
        location: dto.location,
        bio: dto.bio,
        educationJson: dto.education ? (dto.education as any) : undefined,
        skillsJson: dto.skills ? (dto.skills as any) : undefined,
        interestsJson: dto.interests ? (dto.interests as any) : undefined,
        socialLinksJson: dto.socialLinks ? (dto.socialLinks as any) : undefined,
      },
    });

    return this.getProfile(user.id);
  }

  async updateAccountSettings(userId: string, dto: UpdateAccountSettingsDto) {
    const settings = await this.prisma.accountSetting.upsert({
      where: { userId },
      update: {
        language: dto.language,
        timezone: dto.timezone,
        theme: dto.theme,
        showProfile: dto.showProfile,
        marketingEmails: dto.marketingEmails,
        twoFactorEnabled: dto.twoFactorEnabled,
        emailNotifications: dto.emailNotifications,
      },
      create: {
        userId,
        language: dto.language || 'en',
        timezone: dto.timezone || 'Asia/Dhaka',
        theme: dto.theme || 'light',
        showProfile: dto.showProfile ?? true,
        marketingEmails: dto.marketingEmails ?? false,
        twoFactorEnabled: dto.twoFactorEnabled ?? false,
        emailNotifications: dto.emailNotifications ?? true,
      },
    });

    return settings;
  }

  async queryUsers(query: QueryUsersDto, callerOrgId?: string | null, isSuperAdmin = false) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (query.search) {
      where.OR = [
        { fullName: { contains: query.search } },
        { email: { contains: query.search } },
      ];
    }

    if (query.role) {
      where.userRoles = {
        some: {
          role: { name: query.role },
        },
      };
    }

    // Tenant Isolation
    if (!isSuperAdmin) {
      if (callerOrgId) {
        where.memberships = {
          some: { organizationId: callerOrgId },
        };
      }
    } else if (query.organizationId) {
      where.memberships = {
        some: { organizationId: query.organizationId },
      };
    }

    const [total, users] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          userRoles: { include: { role: true } },
          memberships: { include: { organization: true, department: true } },
        },
      }),
    ]);

    const items = users.map((u) => ({
      id: u.id,
      email: u.email,
      fullName: u.fullName,
      phone: u.phone,
      avatarUrl: u.avatarUrl,
      location: u.location,
      status: u.status,
      roles: u.userRoles.map((r) => r.role.name),
      memberships: u.memberships.map((m) => ({
        organizationName: m.organization.name,
        role: m.role,
        departmentName: m.department?.name,
      })),
      createdAt: u.createdAt,
    }));

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getLearnersDirectory() {
    const learners = await this.platform.user.findMany({
      where: {
        userRoles: {
          some: {
            role: { name: 'learner' },
          },
        },
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        avatarUrl: true,
        location: true,
        bio: true,
        status: true,
        createdAt: true,
        memberships: {
          select: {
            organization: {
              select: { id: true, name: true, slug: true },
            },
          },
        },
        _count: {
          select: {
            enrollments: true,
            certificates: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return learners.map((l) => ({
      id: l.id,
      fullName: l.fullName,
      email: l.email,
      phone: l.phone,
      avatarUrl: l.avatarUrl,
      location: l.location,
      bio: l.bio,
      status: l.status,
      createdAt: l.createdAt,
      organization: l.memberships[0]?.organization || null,
      _count: l._count,
    }));
  }
}
