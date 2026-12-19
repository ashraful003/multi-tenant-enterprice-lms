import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { randomBytes } from 'crypto';
import { PrismaService } from '../../database/prisma.service';
import { TenantDb } from '../../database/tenant-db';
import { PasswordUtil } from '../../common/utils/password.util';
import { courseIsInTenant } from '../enrollments/enrollment.rules';
import { AutoEnrollmentService, USER_JOB_ROLES_UPDATED } from './auto-enrollment.service';
import { parseCsv } from './assignment.rules';
import {
  employeeRowSchema,
  EmployeeRow,
  JobRoleDto,
  ProvisionDto,
  RoleAssignmentDto,
  UserJobRolesDto,
} from './role-assignment.dto';

@Injectable()
export class JobRolesService {
  constructor(
    private prisma: PrismaService,
    private db: TenantDb,
    private events: EventEmitter2,
    private engine: AutoEnrollmentService,
  ) {}

  private async requireDepartment(tenantId: string, departmentId?: string | null) {
    if (!departmentId) return;
    const found = await this.prisma.department.findFirst({
      where: { id: departmentId, organizationId: tenantId },
    });
    if (!found) throw new BadRequestException('That department is not in this organization');
  }

  list(tenantId: string) {
    return this.db.run(tenantId, (tx) =>
      tx.jobRole.findMany({
        where: { tenantId },
        orderBy: { title: 'asc' },
        include: {
          department: { select: { id: true, name: true } },
          assignments: { include: { course: { select: { id: true, title: true } } } },
          _count: { select: { users: true } },
        },
      }),
    );
  }

  /** Departments and assignable courses, for the admin screens' drop-downs. */
  async options(tenantId: string) {
    const [departments, courses] = await Promise.all([
      this.prisma.department.findMany({
        where: { organizationId: tenantId },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.course.findMany({
        where: { status: 'PUBLISHED', OR: [{ organizationId: tenantId }, { organizationId: null }] },
        select: { id: true, title: true },
        orderBy: { title: 'asc' },
      }),
    ]);
    return { departments, courses };
  }

  async save(tenantId: string, dto: JobRoleDto, id?: string) {
    await this.requireDepartment(tenantId, dto.departmentId);
    return this.db.run(tenantId, async (tx) => {
      const clash = await tx.jobRole.findFirst({
        where: { tenantId, code: dto.code, NOT: id ? { id } : undefined },
      });
      if (clash) throw new ConflictException(`Job role code "${dto.code}" is already used`);
      const data = { code: dto.code, title: dto.title, departmentId: dto.departmentId ?? null };
      return id
        ? tx.jobRole.update({ where: { id }, data })
        : tx.jobRole.create({ data: { ...data, tenantId } });
    });
  }

  remove(tenantId: string, id: string) {
    return this.db.run(tenantId, (tx) => tx.jobRole.delete({ where: { id } }));
  }

  /** Members of the organization with their department and job roles, for the admin screens. */
  async members(tenantId: string) {
    const members = await this.prisma.organizationMembership.findMany({
      where: { organizationId: tenantId },
      include: { user: { select: { id: true, fullName: true, email: true } }, department: true },
      orderBy: { joinedAt: 'asc' },
    });
    const held = await this.db.run(tenantId, (tx) => tx.userJobRole.findMany({ where: { tenantId } }));
    return members.map((m) => ({
      userId: m.userId,
      fullName: m.user.fullName,
      email: m.user.email,
      role: m.role,
      department: m.department?.name ?? null,
      departmentId: m.departmentId,
      jobRoleIds: held.filter((h) => h.userId === m.userId).map((h) => h.jobRoleId),
    }));
  }

  private async replaceUserRoles(tenantId: string, userId: string, dto: UserJobRolesDto) {
    const member = await this.prisma.organizationMembership.findUnique({
      where: { organizationId_userId: { organizationId: tenantId, userId } },
    });
    if (!member) throw new NotFoundException('That person is not in this organization');

    await this.db.run(tenantId, async (tx) => {
      const known = await tx.jobRole.count({ where: { tenantId, id: { in: dto.jobRoleIds } } });
      if (known !== new Set(dto.jobRoleIds).size) throw new BadRequestException('Unknown job role');
      await tx.userJobRole.deleteMany({ where: { userId, jobRoleId: { notIn: dto.jobRoleIds } } });
      const primary = dto.primaryJobRoleId ?? dto.jobRoleIds[0];
      for (const jobRoleId of dto.jobRoleIds) {
        await tx.userJobRole.upsert({
          where: { uq_user_job_role: { userId, jobRoleId } },
          update: { isPrimary: jobRoleId === primary },
          create: { tenantId, userId, jobRoleId, isPrimary: jobRoleId === primary },
        });
      }
    });
  }

  /** Changing someone's job roles enrols them in the background (UserJobRoleUpdatedEvent). */
  async setUserRoles(tenantId: string, userId: string, dto: UserJobRolesDto) {
    await this.replaceUserRoles(tenantId, userId, dto);
    this.events.emit(USER_JOB_ROLES_UPDATED, { tenantId, userId });
    return { userId, jobRoleIds: dto.jobRoleIds };
  }

  assignments(tenantId: string) {
    return this.db.run(tenantId, (tx) =>
      tx.roleModuleAssignment.findMany({
        where: { tenantId },
        orderBy: { createdAt: 'desc' },
        include: {
          course: { select: { id: true, title: true, status: true } },
          jobRole: { select: { id: true, title: true } },
          department: { select: { id: true, name: true } },
        },
      }),
    );
  }

  async createAssignment(tenantId: string, dto: RoleAssignmentDto) {
    await this.requireDepartment(tenantId, dto.departmentId);
    const course = await this.prisma.course.findUnique({ where: { id: dto.courseId } });
    if (!course || !courseIsInTenant(course, tenantId)) throw new NotFoundException('Course not found');

    const rule = await this.db.run(tenantId, async (tx) => {
      if (dto.jobRoleId && !(await tx.jobRole.findFirst({ where: { id: dto.jobRoleId, tenantId } }))) {
        throw new BadRequestException('Unknown job role');
      }
      return tx.roleModuleAssignment.create({
        data: {
          tenantId,
          courseId: dto.courseId,
          jobRoleId: dto.jobRoleId ?? null,
          departmentId: dto.departmentId ?? null,
          isMandatory: dto.isMandatory,
          dueDays: dto.dueDays ?? null,
          recertIntervalMonths: dto.recertIntervalMonths ?? null,
        },
      });
    });
    const enrolled = await this.engine.applyForRule(tenantId, rule);
    return { ...rule, enrolled };
  }

  removeAssignment(tenantId: string, id: string) {
    return this.db.run(tenantId, (tx) => tx.roleModuleAssignment.delete({ where: { id } }));
  }

  private rowsFrom(dto: ProvisionDto): unknown[] {
    if (dto.rows) return dto.rows;
    const [header, ...lines] = parseCsv(dto.csv!);
    const keys = header.map((h) =>
      h
        .trim()
        .toLowerCase()
        .replace(/[^a-z]/g, ''),
    );
    const column: Record<string, string> = {
      email: 'email',
      fullname: 'fullName',
      name: 'fullName',
      department: 'department',
      jobroles: 'jobRoles',
      jobrole: 'jobRoles',
      employeeid: 'employeeId',
    };
    return lines.map((line) => {
      const row: Record<string, unknown> = {};
      keys.forEach((key, i) => {
        const value = line[i]?.trim();
        if (!column[key] || !value) return;
        row[column[key]] =
          column[key] === 'jobRoles'
            ? value
                .split(';')
                .map((v) => v.trim())
                .filter(Boolean)
            : value;
      });
      return row;
    });
  }

  /** CSV import / HR sync: creates people and enrols them straight away. */
  async provision(tenantId: string, dto: ProvisionDto) {
    const organization = await this.prisma.organization.findUniqueOrThrow({ where: { id: tenantId } });
    const results: {
      row: number;
      email?: string;
      status: 'created' | 'updated' | 'failed';
      enrolled?: number;
      error?: string;
    }[] = [];
    let seats = await this.prisma.organizationMembership.count({
      where: { organizationId: tenantId, status: { in: ['ACTIVE', 'INVITED'] } },
    });

    for (const [index, raw] of this.rowsFrom(dto).entries()) {
      const parsed = employeeRowSchema.safeParse(raw);
      if (!parsed.success) {
        results.push({
          row: index + 1,
          status: 'failed',
          error: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
        });
        continue;
      }
      try {
        const outcome = await this.provisionOne(tenantId, parsed.data, seats < organization.maxSeats);
        if (outcome.newSeat) seats++;
        results.push({
          row: index + 1,
          email: parsed.data.email,
          status: outcome.newSeat ? 'created' : 'updated',
          enrolled: outcome.enrolled,
        });
      } catch (error) {
        results.push({
          row: index + 1,
          email: parsed.data.email,
          status: 'failed',
          error: (error as Error).message,
        });
      }
    }
    return results;
  }

  private async provisionOne(tenantId: string, row: EmployeeRow, seatFree: boolean) {
    let user = await this.prisma.user.findUnique({ where: { email: row.email } });
    const membership =
      user &&
      (await this.prisma.organizationMembership.findUnique({
        where: { organizationId_userId: { organizationId: tenantId, userId: user.id } },
      }));
    if (!membership && !seatFree) throw new BadRequestException('The organization has no free seats');
    if (user && !membership && (await this.db.tenantOf(user.id))) {
      throw new ConflictException('That address already belongs to another organization');
    }

    // no shared temporary password: the person sets their own through "forgot password"
    user ??= await this.prisma.user.create({
      data: {
        email: row.email,
        fullName: row.fullName,
        passwordHash: await PasswordUtil.hash(randomBytes(32).toString('base64url'), 10),
        mustChangePassword: true,
      },
    });

    const department = row.department
      ? await this.prisma.department.upsert({
          where: { organizationId_name: { organizationId: tenantId, name: row.department } },
          update: {},
          create: { organizationId: tenantId, name: row.department },
        })
      : null;

    await this.prisma.organizationMembership.upsert({
      where: { organizationId_userId: { organizationId: tenantId, userId: user.id } },
      update: { departmentId: department?.id ?? undefined, employeeId: row.employeeId },
      create: {
        organizationId: tenantId,
        userId: user.id,
        departmentId: department?.id,
        employeeId: row.employeeId,
        role: 'learner',
      },
    });
    const learnerRole = await this.prisma.role.findUnique({ where: { name: 'learner' } });
    if (learnerRole && !(await this.prisma.userRole.findFirst({ where: { userId: user.id } }))) {
      await this.prisma.userRole.create({
        data: { userId: user.id, roleId: learnerRole.id, organizationId: tenantId },
      });
    }

    if (row.jobRoles.length) {
      const roles = await this.db.run(tenantId, (tx) =>
        tx.jobRole.findMany({ where: { tenantId, code: { in: row.jobRoles } } }),
      );
      const missing = row.jobRoles.filter((code) => !roles.some((r) => r.code === code));
      if (missing.length) throw new BadRequestException(`Unknown job role code: ${missing.join(', ')}`);
      await this.replaceUserRoles(tenantId, user.id, { jobRoleIds: roles.map((r) => r.id) });
    }
    const assigned = await this.engine.applyForUser(tenantId, user.id);
    return { newSeat: !membership, enrolled: assigned.length };
  }
}
