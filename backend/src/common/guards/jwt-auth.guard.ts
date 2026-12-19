import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { IS_PUBLIC_KEY } from '../decorators/roles.decorator';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private jwtService: JwtService,
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extractToken(request);

    if (isPublic) {
      if (token) {
        // Optional auth: try to populate request.user if valid token exists
        try {
          const secret = this.configService.get<string>('jwt.accessSecret');
          const payload = await this.jwtService.verifyAsync(token, { secret });
          (request as any).user = payload;
        } catch {}
      }
      return true;
    }

    if (!token) {
      throw new UnauthorizedException({
        code: 'AUTH_REQUIRED',
        message: 'Authentication token is missing',
      });
    }

    try {
      const secret = this.configService.get<string>('jwt.accessSecret');
      const payload = await this.jwtService.verifyAsync(token, { secret });

      // Verify that user still exists and is ACTIVE
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        include: {
          memberships: true,
          userRoles: { include: { role: true } },
        },
      });

      if (!user || user.status !== 'ACTIVE') {
        throw new UnauthorizedException({
          code: 'ACCOUNT_INACTIVE',
          message: 'User account is inactive or suspended',
        });
      }

      // Check if session is revoked
      if (payload.sessionId) {
        const session = await this.prisma.session.findUnique({
          where: { id: payload.sessionId },
        });
        if (!session || session.isRevoked || session.expiresAt < new Date()) {
          throw new UnauthorizedException({
            code: 'SESSION_REVOKED',
            message: 'Session has expired or was revoked',
          });
        }
      }

      // Determine active role & organization
      const primaryMembership = user.memberships[0];
      const primaryRole = user.userRoles[0]?.role?.name || (user.isSuperAdmin ? 'platform_admin' : 'learner');

      (request as any).user = {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: primaryRole,
        organizationId: primaryMembership?.organizationId || null,
        departmentId: primaryMembership?.departmentId || null,
        isSuperAdmin: user.isSuperAdmin,
        sessionId: payload.sessionId,
      };

      return true;
    } catch (err) {
      if (err instanceof UnauthorizedException) {
        throw err;
      }
      throw new UnauthorizedException({
        code: 'TOKEN_INVALID',
        message: 'Invalid or expired authentication token',
      });
    }
  }

  private extractToken(request: Request): string | null {
    // 1. Authorization header: Bearer <token>
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    if (type === 'Bearer' && token) {
      return token;
    }

    // 2. Cookie extraction (proshikhon_access_token)
    if (request.cookies && request.cookies['proshikhon_access_token']) {
      return request.cookies['proshikhon_access_token'];
    }

    return null;
  }
}
