import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service';
import { PasswordUtil } from '../../common/utils/password.util';
import { endAllSignIns } from '../../common/utils/sign-ins.util';
import { CreateAccountDto, ProvisionDto, SetPasswordDto, VerifyPasswordDto } from './web-accounts.dto';

const slugOf = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const emailTaken = () =>
  new ConflictException({
    code: 'EMAIL_ALREADY_EXISTS',
    message: 'An account with this email address already exists',
  });

const outside = () =>
  new ForbiddenException({
    code: 'OUTSIDE_ORGANIZATION',
    message: 'This email belongs to an account outside this organization',
  });

/**
 * The website has no passwords of its own: people have one account, here, and use it on the website and in
 * the phone app. Only the website's server may call these (service key); it decides who may ask for what.
 */
@Injectable()
export class WebAccountsService {
  /** compared against when there is no such account, so a missing email takes as long as a wrong password */
  private dummyHash?: Promise<string>;

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {}

  private hash(password: string) {
    return PasswordUtil.hash(password, this.config.get<number>('jwt.bcryptSaltRounds') || 12);
  }

  private find(email: string) {
    return this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: {
        userRoles: { include: { role: true } },
        memberships: { include: { organization: true, department: true } },
      },
    });
  }

  async verify({ email, password }: VerifyPasswordDto) {
    const user = await this.find(email);
    if (!user) this.dummyHash ??= this.hash('no such account');
    const matches = await PasswordUtil.compare(password, user?.passwordHash ?? (await this.dummyHash!));
    if (!user || !matches) {
      throw new UnauthorizedException({ code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' });
    }
    if (user.status !== 'ACTIVE') {
      throw new UnauthorizedException({
        code: 'ACCOUNT_SUSPENDED',
        message: 'Your account is suspended or pending verification',
      });
    }

    const membership = user.memberships[0];
    const apiRole = user.isSuperAdmin ? 'platform_admin' : (membership?.role ?? user.userRoles[0]?.role?.name);
    const role =
      apiRole === 'platform_admin' || apiRole === 'trainer'
        ? apiRole
        : apiRole === 'org_admin' || apiRole === 'hr_manager'
          ? 'org_admin'
          : 'learner';
    return {
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      location: user.location,
      role,
      organization: membership?.organization.name ?? null,
      department: membership?.department?.name ?? null,
      mustChangePassword: user.mustChangePassword,
    };
  }

  async exists(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      select: { id: true },
    });
    return { exists: !!user };
  }

  /** Signing up on the website: a learner without an organization, as in the phone app. */
  async create(dto: CreateAccountDto) {
    const email = dto.email.toLowerCase();
    if ((await this.exists(email)).exists) throw emailTaken();
    const learner = await this.prisma.role.findUnique({ where: { name: 'learner' } });
    try {
      const user = await this.prisma.user.create({
        data: {
          email,
          fullName: dto.fullName,
          phone: dto.phone || '',
          passwordHash: await this.hash(dto.password),
          accountSetting: { create: {} },
          userRoles: learner ? { create: { roleId: learner.id } } : undefined,
        },
      });
      return { userId: user.id };
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') throw emailTaken();
      throw error;
    }
  }

  /** A new password the website has already authorised (a reset link, or the old password). */
  async setPassword(dto: SetPasswordDto) {
    const email = dto.email.toLowerCase();
    let userId = (await this.prisma.user.findUnique({ where: { email }, select: { id: true } }))?.id;
    if (!userId) {
      // someone the website knows who has never had an account here
      if (!dto.identity) {
        throw new NotFoundException({ code: 'ACCOUNT_NOT_FOUND', message: 'There is no account for this email' });
      }
      const { fullName, role, tenant } = dto.identity;
      const user = await this.prisma.user.create({
        data: {
          email,
          fullName,
          emailVerified: true,
          isSuperAdmin: role === 'platform_admin',
          passwordHash: await this.hash(dto.password),
          accountSetting: { create: {} },
        },
      });
      userId = user.id;
      if (tenant && role !== 'platform_admin') await this.join(userId, tenant, role);
      await this.giveRole(userId, role);
      return { userId };
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: await this.hash(dto.password), mustChangePassword: false },
    });
    await endAllSignIns(this.prisma, userId);
    return { userId };
  }

  /** An administrator creates a sign-in for someone in their organization, or gives them a new password. */
  async provision(dto: ProvisionDto) {
    const email = dto.email.toLowerCase();
    const user = await this.find(email);

    if (user) {
      if (!dto.allowExisting) throw emailTaken();
      const organization = await this.organization(dto.tenant);
      const inThis = user.memberships.some((m) => m.organizationId === organization?.id);
      const elsewhere = user.memberships.some((m) => m.organizationId !== organization?.id);
      // never reach into a platform admin account, another organization, or a personal account
      if (user.isSuperAdmin || elsewhere || (!inThis && !dto.knownMember)) throw outside();
      await this.prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: await this.hash(dto.password), mustChangePassword: dto.mustChange },
      });
      await endAllSignIns(this.prisma, user.id);
      if (!inThis) await this.join(user.id, dto.tenant, dto.role, dto.department);
      return { userId: user.id, created: false };
    }

    let userId: string;
    try {
      const created = await this.prisma.user.create({
        data: {
          email,
          fullName: dto.fullName,
          phone: dto.phone || '',
          emailVerified: true,
          mustChangePassword: dto.mustChange,
          passwordHash: await this.hash(dto.password),
          accountSetting: { create: {} },
        },
      });
      userId = created.id;
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') throw emailTaken();
      throw error;
    }
    await this.join(userId, dto.tenant, dto.role, dto.department);
    await this.giveRole(userId, dto.role);
    return { userId, created: true };
  }

  private organization(name: string) {
    return this.prisma.organization.findFirst({
      where: { OR: [{ name: { equals: name, mode: 'insensitive' } }, { slug: slugOf(name) }] },
    });
  }

  private async join(userId: string, tenant: string, role: string, departmentName?: string) {
    const organization =
      (await this.organization(tenant)) ??
      (await this.prisma.organization.create({ data: { name: tenant, slug: slugOf(tenant) } }));
    const department = departmentName
      ? await this.prisma.department.upsert({
          where: { organizationId_name: { organizationId: organization.id, name: departmentName } },
          update: {},
          create: { organizationId: organization.id, name: departmentName },
        })
      : null;
    await this.prisma.organizationMembership.upsert({
      where: { organizationId_userId: { organizationId: organization.id, userId } },
      update: {},
      create: { organizationId: organization.id, userId, role, departmentId: department?.id },
    });
    return organization.id;
  }

  private async giveRole(userId: string, name: string) {
    const role = await this.prisma.role.findUnique({ where: { name } });
    if (!role || (await this.prisma.userRole.findFirst({ where: { userId, roleId: role.id } }))) return;
    const membership = await this.prisma.organizationMembership.findFirst({ where: { userId } });
    await this.prisma.userRole.create({
      data: { userId, roleId: role.id, organizationId: membership?.organizationId ?? null },
    });
  }
}
