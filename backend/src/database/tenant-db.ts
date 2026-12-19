import { ForbiddenException, Injectable, OnModuleDestroy } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';
import { PrismaService } from './prisma.service';

export type Tx = Prisma.TransactionClient;

/**
 * The connection that bypasses Row-Level Security. Only for work that is genuinely platform-wide:
 * platform administrator reports, seeding and data import.
 */
@Injectable()
export class PlatformPrismaService extends PrismaClient implements OnModuleDestroy {
  constructor() {
    const url = process.env.PLATFORM_DATABASE_URL || process.env.DATABASE_URL;
    super({ datasources: { db: { url } }, log: ['error', 'warn'] });
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}

/**
 * Tables with Row-Level Security are only visible inside a transaction that names its tenant
 * (SET LOCAL app.current_tenant_id). Everything that reads or writes them goes through here.
 */
@Injectable()
export class TenantDb {
  constructor(private prisma: PrismaService) {}

  run<T>(tenantId: string | null | undefined, work: (tx: Tx) => Promise<T>): Promise<T> {
    if (!tenantId) {
      throw new ForbiddenException({ code: 'TENANT_REQUIRED', message: 'This action needs an organization' });
    }
    return this.prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT set_config('app.current_tenant_id', ${tenantId}, true)`;
        return work(tx);
      },
      { maxWait: 10_000, timeout: 30_000 },
    );
  }

  /**
   * Work on one person's own rows (tables with a user_id policy). The database itself refuses any row that is
   * not theirs, so a mistake in the code cannot read or write another person's records.
   */
  asUser<T>(userId: string, work: (tx: Tx) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT set_config('app.current_user_id', ${userId}, true)`;
        return work(tx);
      },
      { maxWait: 10_000, timeout: 30_000 },
    );
  }

  /** The organization a user belongs to (memberships are not tenant-restricted). */
  async tenantOf(userId: string): Promise<string | null> {
    const membership = await this.prisma.organizationMembership.findFirst({
      where: { userId },
      orderBy: { joinedAt: 'asc' },
      select: { organizationId: true },
    });
    return membership?.organizationId ?? null;
  }

  /** Runs in the user's own organization; users without one have no tenant data. */
  async forUser<T>(userId: string, work: (tx: Tx, tenantId: string) => Promise<T>): Promise<T> {
    const tenantId = await this.tenantOf(userId);
    return this.run(tenantId, (tx) => work(tx, tenantId!));
  }

  /** Reads one certificate by its public number, without knowing its tenant. */
  verifying<T>(certificateNumber: string, work: (tx: Tx) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.verify_code', ${certificateNumber}, true)`;
      return work(tx);
    });
  }

  /** Every tenant, for scheduled jobs that visit each in turn. */
  async tenantIds(): Promise<string[]> {
    const rows = await this.prisma.organization.findMany({ where: { isActive: true }, select: { id: true } });
    return rows.map((row) => row.id);
  }
}
