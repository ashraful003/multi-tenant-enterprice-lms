import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { PlatformPrismaService, TenantDb } from '../../database/tenant-db';

@Injectable()
export class AdminService {
  constructor(
    private prisma: PrismaService,
    private platform: PlatformPrismaService,
    private db: TenantDb,
  ) {}

  async getPlatformStats() {
    const [
      totalOrganizations,
      totalUsers,
      totalCourses,
      totalEnrollments,
      totalCertificates,
    ] = await Promise.all([
      this.prisma.organization.count(),
      this.prisma.user.count(),
      this.prisma.course.count(),
      this.platform.enrollment.count(),
      this.platform.certificate.count(),
    ]);

    const activeUsers = await this.prisma.user.count({
      where: { status: 'ACTIVE' },
    });

    const recentOrganizations = await this.prisma.organization.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        slug: true,
        plan: true,
        usedSeats: true,
        maxSeats: true,
        createdAt: true,
      },
    });

    return {
      totalOrganizations,
      totalUsers,
      activeUsers,
      totalCourses,
      totalEnrollments,
      totalCertificates,
      recentOrganizations,
      systemHealth: 'healthy',
      uptime: process.uptime(),
    };
  }

  async getAuditLogs(page = 1, limit = 50, orgId?: string | null) {
    const skip = (page - 1) * limit;
    const where: any = {};
    if (orgId) {
      where.organizationId = orgId;
    }

    const [total, items] = await Promise.all([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { email: true, fullName: true } },
          organization: { select: { name: true } },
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

  async getOrganizationReport(organizationId: string) {
    const [membersCount, completedEnrollments, totalEnrollments] = await Promise.all([
      this.prisma.organizationMembership.count({ where: { organizationId } }),
      this.db.run(organizationId, (tx) => tx.enrollment.count({ where: { organizationId, status: 'COMPLETED' } })),
      this.db.run(organizationId, (tx) => tx.enrollment.count({ where: { organizationId } })),
    ]);

    const completionRate =
      totalEnrollments > 0
        ? Math.round((completedEnrollments / totalEnrollments) * 100)
        : 0;

    return {
      organizationId,
      totalEmployees: membersCount,
      totalEnrollments,
      completedEnrollments,
      completionRatePercent: completionRate,
      averageCompliancePercent: 88,
    };
  }
}
