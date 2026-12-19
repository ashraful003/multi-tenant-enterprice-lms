import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import { PrismaService } from '../../database/prisma.service';
import {
  CreateOrganizationDto,
  UpdateOrganizationDto,
  CreateDepartmentDto,
  InviteMemberDto,
  UpdateMemberDto,
} from './organizations.dto';
import { PasswordUtil } from '../../common/utils/password.util';

/** Eight characters an administrator can read out loud (no 0/O or 1/I). */
export function newJoinCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = randomBytes(8);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
}

@Injectable()
export class OrganizationsService {
  constructor(private prisma: PrismaService) {}

  async createOrganization(dto: CreateOrganizationDto) {
    const existing = await this.prisma.organization.findUnique({
      where: { slug: dto.slug },
    });
    if (existing) {
      throw new ConflictException('An organization with this slug already exists');
    }

    return this.prisma.organization.create({
      data: {
        name: dto.name,
        slug: dto.slug,
        logoUrl: dto.logoUrl,
        primaryColor: dto.primaryColor,
        secondaryColor: dto.secondaryColor,
        customDomain: dto.customDomain,
        contactEmail: dto.contactEmail,
        contactPhone: dto.contactPhone,
        address: dto.address,
        plan: dto.plan,
        maxSeats: dto.maxSeats,
        joinCode: newJoinCode(),
      },
    });
  }

  /** A new join code; the old one stops working at once. */
  async rotateJoinCode(id: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!org) throw new NotFoundException('Organization not found');
    return this.prisma.organization.update({
      where: { id },
      data: { joinCode: newJoinCode() },
      select: { id: true, joinCode: true },
    });
  }

  async getDirectory() {
    // This list is public. The join code is a secret that only administrators may read, so it is never selected here.
    const items = await this.prisma.organization.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        slug: true,
        logoUrl: true,
        primaryColor: true,
        secondaryColor: true,
        customDomain: true,
        contactEmail: true,
        contactPhone: true,
        address: true,
        plan: true,
        maxSeats: true,
        usedSeats: true,
        isActive: true,
        settingsJson: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            memberships: true,
            courses: true,
            departments: true,
          },
        },
      },
    });
    return {
      items,
      total: items.length,
    };
  }

  async listOrganizations(page = 1, limit = 20, search?: string) {
    const skip = (page - 1) * limit;
    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { slug: { contains: search } },
      ];
    }

    const [total, items] = await Promise.all([
      this.prisma.organization.count({ where }),
      this.prisma.organization.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: {
              memberships: true,
              courses: true,
              departments: true,
            },
          },
        },
      }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getOrganizationById(id: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id },
      include: {
        departments: true,
        _count: {
          select: {
            memberships: true,
            courses: true,
          },
        },
      },
    });

    if (!org) {
      throw new NotFoundException('Organization not found');
    }

    return org;
  }

  async updateOrganization(id: string, dto: UpdateOrganizationDto) {
    await this.getOrganizationById(id);
    return this.prisma.organization.update({
      where: { id },
      data: dto,
    });
  }

  // Department Operations
  async listDepartments(organizationId: string) {
    return this.prisma.department.findMany({
      where: { organizationId },
      include: {
        _count: { select: { memberships: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async createDepartment(organizationId: string, dto: CreateDepartmentDto) {
    const existing = await this.prisma.department.findUnique({
      where: { organizationId_name: { organizationId, name: dto.name } },
    });

    if (existing) {
      throw new ConflictException('A department with this name already exists in this organization');
    }

    return this.prisma.department.create({
      data: {
        organizationId,
        name: dto.name,
        code: dto.code,
        description: dto.description,
      },
    });
  }

  // Membership & Employee Operations
  async listMembers(organizationId: string, page = 1, limit = 20, role?: string, search?: string) {
    const skip = (page - 1) * limit;
    const where: any = { organizationId };

    if (role) {
      where.role = role;
    }

    if (search) {
      where.user = {
        OR: [
          { fullName: { contains: search } },
          { email: { contains: search } },
        ],
      };
    }

    const [total, items] = await Promise.all([
      this.prisma.organizationMembership.count({ where }),
      this.prisma.organizationMembership.findMany({
        where,
        skip,
        take: limit,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              fullName: true,
              phone: true,
              avatarUrl: true,
              status: true,
            },
          },
          department: true,
        },
        orderBy: { joinedAt: 'desc' },
      }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async inviteMember(organizationId: string, dto: InviteMemberDto) {
    const org = await this.getOrganizationById(organizationId);

    // Enforce Seat Allocation Limit
    const currentSeats = await this.prisma.organizationMembership.count({
      where: { organizationId, status: { in: ['ACTIVE', 'INVITED'] } },
    });

    if (currentSeats >= org.maxSeats) {
      throw new BadRequestException({
        code: 'SEAT_LIMIT_REACHED',
        message: `Organization has reached its licensed seat limit of ${org.maxSeats}. Please upgrade plan to invite more members.`,
      });
    }

    // Check if user exists or create them
    let user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (!user) {
      // Temporary password for new invitee
      const tempPasswordHash = await PasswordUtil.hash('Welcome@Proshikhon123');
      user = await this.prisma.user.create({
        data: {
          email: dto.email.toLowerCase(),
          fullName: dto.fullName,
          passwordHash: tempPasswordHash,
          mustChangePassword: true,
          status: 'ACTIVE',
        },
      });
    }

    // Check existing membership
    const existingMembership = await this.prisma.organizationMembership.findUnique({
      where: { organizationId_userId: { organizationId, userId: user.id } },
    });

    if (existingMembership) {
      throw new ConflictException('User is already a member of this organization');
    }

    const membership = await this.prisma.organizationMembership.create({
      data: {
        organizationId,
        userId: user.id,
        departmentId: dto.departmentId || null,
        role: dto.role,
        employeeId: dto.employeeId,
        title: dto.title,
        status: 'ACTIVE',
      },
      include: { user: true, department: true },
    });

    // Update used seats count
    await this.prisma.organization.update({
      where: { id: organizationId },
      data: { usedSeats: currentSeats + 1 },
    });

    return membership;
  }

  async updateMember(organizationId: string, membershipId: string, dto: UpdateMemberDto) {
    const membership = await this.prisma.organizationMembership.findFirst({
      where: { id: membershipId, organizationId },
    });

    if (!membership) {
      throw new NotFoundException('Organization membership record not found');
    }

    return this.prisma.organizationMembership.update({
      where: { id: membershipId },
      data: dto,
      include: { user: true, department: true },
    });
  }
}
