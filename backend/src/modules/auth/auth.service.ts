import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service';
import { PasswordUtil } from '../../common/utils/password.util';
import { endAllSignIns } from '../../common/utils/sign-ins.util';
import {
  RegisterDto,
  LoginDto,
  ChangePasswordDto,
  ForgotPasswordDto,
  ResetPasswordDto,
} from './auth.dto';
import { createHash, randomBytes, randomUUID } from 'crypto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  async register(dto: RegisterDto, ip = '', userAgent = '') {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (existing) {
      throw new ConflictException({
        code: 'EMAIL_ALREADY_EXISTS',
        message: 'An account with this email address already exists',
      });
    }

    const saltRounds = this.configService.get<number>('jwt.bcryptSaltRounds') || 12;
    const passwordHash = await PasswordUtil.hash(dto.password, saltRounds);

    let organizationId: string | null = null;
    if (dto.organizationSlug) {
      const org = await this.prisma.organization.findUnique({
        where: { slug: dto.organizationSlug },
      });
      if (org) {
        organizationId = org.id;
      }
    }

    // Default role: learner
    const learnerRole = await this.prisma.role.findUnique({
      where: { name: 'learner' },
    });

    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        passwordHash,
        fullName: dto.fullName,
        phone: dto.phone || '',
        accountSetting: {
          create: {
            language: 'en',
            timezone: 'Asia/Dhaka',
            theme: 'light',
          },
        },
        userRoles: learnerRole
          ? {
              create: {
                roleId: learnerRole.id,
                organizationId,
              },
            }
          : undefined,
        memberships: organizationId
          ? {
              create: {
                organizationId,
                role: 'learner',
              },
            }
          : undefined,
      },
    });

    return this.generateAuthResult(user, 'learner', organizationId, ip, userAgent);
  }

  async login(dto: LoginDto, ip = '', userAgent = '') {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
      include: {
        userRoles: { include: { role: true } },
        memberships: { include: { organization: true, department: true } },
      },
    });

    if (!user) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
      });
    }

    if (user.status !== 'ACTIVE') {
      throw new UnauthorizedException({
        code: 'ACCOUNT_SUSPENDED',
        message: 'Your account is suspended or pending verification',
      });
    }

    const isMatch = await PasswordUtil.compare(dto.password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
      });
    }

    const primaryRole =
      user.userRoles[0]?.role?.name || (user.isSuperAdmin ? 'platform_admin' : 'learner');
    const primaryOrgId = user.memberships[0]?.organizationId || null;

    return this.generateAuthResult(user, primaryRole, primaryOrgId, ip, userAgent);
  }

  async refreshTokens(refreshTokenRaw: string, ip = '', userAgent = '') {
    const tokenHash = this.hashToken(refreshTokenRaw);

    const tokenRecord = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: { include: { userRoles: { include: { role: true } }, memberships: true } } },
    });

    if (!tokenRecord) {
      throw new UnauthorizedException({
        code: 'INVALID_REFRESH_TOKEN',
        message: 'Refresh token is invalid or expired',
      });
    }

    // Refresh token reuse detection!
    if (tokenRecord.isRevoked) {
      this.logger.warn(
        `🚨 Suspicious refresh token reuse detected for family ${tokenRecord.familyId}. Revoking all tokens!`,
      );
      // Revoke all tokens belonging to this family
      await this.prisma.refreshToken.updateMany({
        where: { familyId: tokenRecord.familyId },
        data: { isRevoked: true },
      });
      // Revoke all sessions for safety
      await this.prisma.session.updateMany({
        where: { userId: tokenRecord.userId },
        data: { isRevoked: true },
      });
      throw new UnauthorizedException({
        code: 'TOKEN_COMPROMISED',
        message: 'Refresh token reuse detected. Please log in again.',
      });
    }

    if (tokenRecord.expiresAt < new Date()) {
      throw new UnauthorizedException({
        code: 'REFRESH_TOKEN_EXPIRED',
        message: 'Refresh token has expired',
      });
    }

    // Revoke old token
    await this.prisma.refreshToken.update({
      where: { id: tokenRecord.id },
      data: { isRevoked: true },
    });

    const user = tokenRecord.user;
    const primaryRole =
      user.userRoles[0]?.role?.name || (user.isSuperAdmin ? 'platform_admin' : 'learner');
    const primaryOrgId = user.memberships[0]?.organizationId || null;

    return this.generateAuthResult(
      user,
      primaryRole,
      primaryOrgId,
      ip,
      userAgent,
      tokenRecord.familyId,
    );
  }

  async logout(userId: string, sessionId?: string, refreshTokenRaw?: string) {
    if (sessionId) {
      await this.prisma.session.updateMany({
        where: { id: sessionId, userId },
        data: { isRevoked: true },
      });
    }

    if (refreshTokenRaw) {
      const tokenHash = this.hashToken(refreshTokenRaw);
      await this.prisma.refreshToken.updateMany({
        where: { tokenHash },
        data: { isRevoked: true },
      });
    }

    return { message: 'Logged out successfully' };
  }

  async logoutAll(userId: string) {
    await this.prisma.session.updateMany({
      where: { userId },
      data: { isRevoked: true },
    });

    await this.prisma.refreshToken.updateMany({
      where: { userId },
      data: { isRevoked: true },
    });

    return { message: 'All active sessions have been terminated' };
  }

  async changePassword(userId: string, dto: ChangePasswordDto, ip = '', userAgent = '') {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { userRoles: { include: { role: true } }, memberships: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const isMatch = await PasswordUtil.compare(dto.currentPassword, user.passwordHash);
    if (!isMatch) {
      throw new BadRequestException({
        code: 'INVALID_CURRENT_PASSWORD',
        message: 'The current password you provided is incorrect',
      });
    }

    const saltRounds = this.configService.get<number>('jwt.bcryptSaltRounds') || 12;
    const newHash = await PasswordUtil.hash(dto.newPassword, saltRounds);

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash: newHash,
        mustChangePassword: false,
      },
    });

    // every device signs in again with the new password; this one is given its new tokens right away
    await endAllSignIns(this.prisma, userId);
    const role = user.userRoles[0]?.role?.name || (user.isSuperAdmin ? 'platform_admin' : 'learner');
    const tokens = await this.generateAuthResult(
      { ...user, mustChangePassword: false },
      role,
      user.memberships[0]?.organizationId || null,
      ip,
      userAgent,
    );

    return { message: 'Password changed successfully', ...tokens };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    // Return success even if user not found to prevent email enumeration
    if (!user) {
      return { message: 'If an account exists, a password reset email has been sent.' };
    }

    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = this.hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await this.prisma.passwordResetToken.create({
      data: {
        email: user.email,
        tokenHash,
        expiresAt,
      },
    });

    this.logger.log(`Password reset link requested for ${user.email}. Token generated.`);
    return {
      message: 'If an account exists, a password reset email has been sent.',
      resetToken: process.env.NODE_ENV === 'development' ? rawToken : undefined,
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const tokenHash = this.hashToken(dto.token);

    const resetRecord = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
    });

    if (!resetRecord || resetRecord.isUsed || resetRecord.expiresAt < new Date()) {
      throw new BadRequestException({
        code: 'INVALID_RESET_TOKEN',
        message: 'Password reset link is invalid or has expired',
      });
    }

    const saltRounds = this.configService.get<number>('jwt.bcryptSaltRounds') || 12;
    const newHash = await PasswordUtil.hash(dto.newPassword, saltRounds);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { email: resetRecord.email },
        data: { passwordHash: newHash, mustChangePassword: false },
      }),
      this.prisma.passwordResetToken.update({
        where: { id: resetRecord.id },
        data: { isUsed: true },
      }),
    ]);
    const owner = await this.prisma.user.findUnique({ where: { email: resetRecord.email } });
    if (owner) await endAllSignIns(this.prisma, owner.id);

    return { message: 'Password has been reset successfully. You can now log in.' };
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        accountSetting: true,
        userRoles: { include: { role: true } },
        memberships: { include: { organization: true, department: true } },
      },
    });

    if (!user) {
      throw new NotFoundException('User profile not found');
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
      isSuperAdmin: user.isSuperAdmin,
      education: user.educationJson || [],
      skills: user.skillsJson || [],
      interests: user.interestsJson || [],
      socialLinks: user.socialLinksJson || [],
      roles: user.userRoles.map((ur) => ur.role.name),
      memberships: user.memberships.map((m) => ({
        organizationId: m.organizationId,
        organizationName: m.organization.name,
        role: m.role,
        departmentName: m.department?.name || null,
      })),
      settings: user.accountSetting,
    };
  }

  private async generateAuthResult(
    user: any,
    role: string,
    organizationId: string | null,
    ip = '',
    userAgent = '',
    existingFamilyId?: string,
  ) {
    // 1. Create a server session
    const sessionExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
    const session = await this.prisma.session.create({
      data: {
        userId: user.id,
        role,
        ipAddress: ip,
        userAgent,
        expiresAt: sessionExpiresAt,
      },
    });

    // 2. Generate Access Token
    const accessSecret = this.configService.get<string>('jwt.accessSecret');
    const accessExpiresIn = this.configService.get<string>('jwt.accessExpiresIn') || '15m';

    const accessToken = await this.jwtService.signAsync(
      {
        sub: user.id,
        email: user.email,
        role,
        organizationId,
        sessionId: session.id,
      },
      { secret: accessSecret, expiresIn: accessExpiresIn },
    );

    // 3. Generate Rotating Refresh Token
    const rawRefreshToken = randomBytes(40).toString('hex');
    const refreshHash = this.hashToken(rawRefreshToken);
    const familyId = existingFamilyId || randomUUID();
    const refreshExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    await this.prisma.refreshToken.create({
      data: {
        tokenHash: refreshHash,
        userId: user.id,
        familyId,
        expiresAt: refreshExpiresAt,
      },
    });

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role,
        organizationId,
        avatarUrl: user.avatarUrl,
      },
      expiresIn: accessExpiresIn,
    };
  }
}
