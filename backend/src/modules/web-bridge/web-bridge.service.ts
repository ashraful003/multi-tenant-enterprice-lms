import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { randomBytes } from 'crypto';
import { PrismaService } from '../../database/prisma.service';
import { PasswordUtil } from '../../common/utils/password.util';

export interface WebIdentity {
  email: string;
  fullName: string;
  role: 'learner' | 'trainer' | 'org_admin' | 'platform_admin';
  tenant?: string;
}

export const TOKEN_TTL_SEC = 600;

/**
 * The website keeps its own session cookie (passwords are checked by WebAccountsService). It asks here for a
 * short-lived access token for whoever is signed in, so that every endpoint keeps its normal role and tenant
 * checks.
 */
@Injectable()
export class WebBridgeService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
  ) {}

  async token(identity: WebIdentity) {
    try {
      return await this.issue(identity);
    } catch (error) {
      // someone else created the same account between our read and our write: read it again
      if ((error as { code?: string }).code !== 'P2002') throw error;
      return this.issue(identity);
    }
  }

  private async issue(identity: WebIdentity) {
    const email = identity.email.toLowerCase();
    let user = await this.prisma.user.findUnique({ where: { email }, include: { memberships: true } });
    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email,
          fullName: identity.fullName,
          emailVerified: true,
          isSuperAdmin: identity.role === 'platform_admin',
          passwordHash: await PasswordUtil.hash(randomBytes(32).toString('base64url'), 10),
        },
        include: { memberships: true },
      });
    }

    let organizationId = user.memberships[0]?.organizationId ?? null;
    if (!organizationId && identity.tenant && identity.role !== 'platform_admin') {
      const slug = identity.tenant
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const organization =
        (await this.prisma.organization.findFirst({
          where: { OR: [{ name: { equals: identity.tenant, mode: 'insensitive' } }, { slug }] },
        })) ?? (await this.prisma.organization.create({ data: { name: identity.tenant, slug } }));
      organizationId = organization.id;
      await this.prisma.organizationMembership.create({
        data: { organizationId, userId: user.id, role: identity.role },
      });
    } else if (organizationId && user.memberships[0].role !== identity.role) {
      await this.prisma.organizationMembership.update({
        where: { id: user.memberships[0].id },
        data: { role: identity.role },
      });
    }

    const role = await this.prisma.role.findUnique({ where: { name: identity.role } });
    if (role) {
      const current = await this.prisma.userRole.findMany({ where: { userId: user.id } });
      if (current.length !== 1 || current[0].roleId !== role.id) {
        await this.prisma.userRole.deleteMany({ where: { userId: user.id } });
        await this.prisma.userRole.create({ data: { userId: user.id, roleId: role.id, organizationId } });
      }
    }

    const accessToken = await this.jwt.signAsync(
      { sub: user.id, email, role: identity.role, organizationId },
      { secret: this.config.get<string>('jwt.accessSecret'), expiresIn: TOKEN_TTL_SEC },
    );
    return { accessToken, expiresInSec: TOKEN_TTL_SEC, userId: user.id, organizationId };
  }
}
