import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { TenantDb } from '../../database/tenant-db';
import { COLLECTIONS, ListRecordsDto, PutRecordsDto } from './user-data.dto';

export interface RejectedRecord {
  collection: string;
  id: string;
  reason: string;
}

/** The phone app's saved data, one person at a time. PostgreSQL holds it; the phone only keeps a cache. */
@Injectable()
export class UserDataService {
  constructor(
    private prisma: PrismaService,
    private db: TenantDb,
  ) {}

  /** Everything this person changed since a moment (or everything), oldest first. Removed items come back marked. */
  async list(userId: string, query: ListRecordsDto) {
    const since = query.since ? new Date(query.since) : null;
    const rows = await this.db.asUser(userId, (tx) =>
      tx.userRecord.findMany({
        where: { userId, ...(since ? { updatedAt: { gt: since } } : {}) },
        orderBy: { updatedAt: 'asc' },
        take: query.limit + 1,
      }),
    );
    const hasMore = rows.length > query.limit;
    const page = hasMore ? rows.slice(0, query.limit) : rows;
    return {
      records: page.map((r) => ({
        collection: r.collection,
        id: r.recordId,
        data: r.data,
        deleted: r.deleted,
        at: r.clientAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
      })),
      hasMore,
      serverTime: new Date().toISOString(),
    };
  }

  /**
   * Saves a batch. A record the server cannot accept is named in "rejected" (and skipped) instead of failing the
   * whole batch, so one bad item can never block the phone's other changes. A change older than what the server
   * already holds is ignored ("stale"): the newest change wins, whichever device sent it.
   */
  async put(userId: string, dto: PutRecordsDto) {
    const now = Date.now();
    const rejected: RejectedRecord[] = [];
    const accepted: {
      collection: string;
      id: string;
      json: string;
      deleted: boolean;
      at: Date;
    }[] = [];

    for (const record of dto.records) {
      const rule = COLLECTIONS[record.collection];
      const reject = (reason: string) =>
        rejected.push({ collection: record.collection, id: record.id, reason });
      if (!rule) {
        reject('Unknown collection');
        continue;
      }
      if (!rule.idPattern.test(record.id)) {
        reject('Invalid id');
        continue;
      }
      const json = JSON.stringify(record.data);
      if (Buffer.byteLength(json) > rule.maxBytes) {
        reject('Record is too large');
        continue;
      }
      // a phone with a wrong clock must not win every conflict from the future
      const at = new Date(Math.min(new Date(record.at).getTime(), now));
      accepted.push({
        collection: record.collection,
        id: record.id,
        json,
        deleted: record.deleted,
        at,
      });
    }

    let applied = 0;
    if (accepted.length) {
      applied = await this.db.asUser(userId, async (tx) => {
        let count = 0;
        for (const r of accepted) {
          count += await tx.$executeRaw`
            INSERT INTO user_records (user_id, collection, record_id, data, deleted, client_at, updated_at)
            VALUES (${userId}::uuid, ${r.collection}, ${r.id}, ${r.json}::jsonb, ${r.deleted}, ${r.at}, now())
            ON CONFLICT (user_id, collection, record_id) DO UPDATE
              SET data = EXCLUDED.data, deleted = EXCLUDED.deleted, client_at = EXCLUDED.client_at, updated_at = now()
              WHERE user_records.client_at <= EXCLUDED.client_at`;
        }
        return count;
      });
    }
    return { applied, stale: accepted.length - applied, rejected };
  }

  /** A learner types the code an administrator gave them and becomes a member of that organization. */
  async joinOrganization(userId: string, rawCode: string) {
    const code = rawCode.trim().toUpperCase();
    const org = await this.prisma.organization.findFirst({
      where: { joinCode: code, isActive: true },
    });
    if (!org) {
      throw new NotFoundException({
        code: 'INVALID_JOIN_CODE',
        message: 'That organization code was not found.',
      });
    }

    const existing = await this.prisma.organizationMembership.findFirst({
      where: { userId },
    });
    if (existing && existing.organizationId !== org.id) {
      throw new ConflictException({
        code: 'ALREADY_IN_ORGANIZATION',
        message: 'This account already belongs to another organization.',
      });
    }
    if (!existing) {
      if (org.usedSeats >= org.maxSeats) {
        throw new ConflictException({
          code: 'NO_SEATS_LEFT',
          message: 'This organization has no free seats.',
        });
      }
      await this.prisma.$transaction(async (tx) => {
        await tx.organizationMembership.create({
          data: { organizationId: org.id, userId, role: 'learner' },
        });
        await tx.organization.update({
          where: { id: org.id },
          data: { usedSeats: { increment: 1 } },
        });
        await tx.userRole.updateMany({
          where: { userId, organizationId: null },
          data: { organizationId: org.id },
        });
      });
    }
    return {
      id: org.id,
      name: org.name,
      slug: org.slug,
      primaryColor: org.primaryColor,
      secondaryColor: org.secondaryColor,
      logoUrl: org.logoUrl,
    };
  }

  /** The organization this person belongs to, if any. */
  async myOrganization(userId: string) {
    const membership = await this.prisma.organizationMembership.findFirst({
      where: { userId },
      orderBy: { joinedAt: 'asc' },
      include: { organization: true },
    });
    const org = membership?.organization;
    return org
      ? {
          id: org.id,
          name: org.name,
          slug: org.slug,
          primaryColor: org.primaryColor,
          secondaryColor: org.secondaryColor,
          logoUrl: org.logoUrl,
        }
      : null;
  }
}
