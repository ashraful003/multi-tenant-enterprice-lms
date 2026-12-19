import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PrismaService } from '../../database/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UnauthorizedException, ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

describe('AuthService (Unit Tests)', () => {
  let service: AuthService;
  let prisma: any;
  let jwtService: any;
  let configService: any;

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      role: {
        findUnique: jest.fn(),
      },
      session: {
        create: jest.fn().mockResolvedValue({ id: 'sess-1' }),
        updateMany: jest.fn(),
      },
      refreshToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
    };

    jwtService = {
      signAsync: jest.fn().mockResolvedValue('mock_jwt_access_token'),
    };

    configService = {
      get: jest.fn((key: string) => {
        if (key === 'jwt.accessSecret') return 'test_jwt_secret_key_12345';
        if (key === 'jwt.accessExpiresIn') return '15m';
        if (key === 'jwt.bcryptSaltRounds') return 10;
        return null;
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('register()', () => {
    it('should throw ConflictException if email is already taken', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'existing-id', email: 'test@example.com' });

      await expect(
        service.register({
          email: 'test@example.com',
          password: 'Password123',
          fullName: 'Test User',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('should hash password and create learner user successfully', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.role.findUnique.mockResolvedValue({ id: 'role-learner', name: 'learner' });
      prisma.user.create.mockResolvedValue({
        id: 'user-new',
        email: 'test@example.com',
        fullName: 'Test User',
        avatarUrl: null,
      });

      const result = await service.register({
        email: 'test@example.com',
        password: 'Password123',
        fullName: 'Test User',
      });

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result.user.email).toBe('test@example.com');
      expect(prisma.session.create).toHaveBeenCalled();
      expect(prisma.refreshToken.create).toHaveBeenCalled();
    });
  });

  describe('login()', () => {
    it('should throw UnauthorizedException on invalid password', async () => {
      const hash = await bcrypt.hash('CorrectPassword1', 10);
      prisma.user.findUnique.mockResolvedValue({
        id: 'u-1',
        email: 'user@example.com',
        passwordHash: hash,
        status: 'ACTIVE',
        userRoles: [{ role: { name: 'learner' } }],
        memberships: [],
      });

      await expect(
        service.login({
          email: 'user@example.com',
          password: 'WrongPassword1',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should authenticate and generate token pair on correct credentials', async () => {
      const hash = await bcrypt.hash('Password123', 10);
      prisma.user.findUnique.mockResolvedValue({
        id: 'u-1',
        email: 'user@example.com',
        fullName: 'Learner User',
        passwordHash: hash,
        status: 'ACTIVE',
        userRoles: [{ role: { name: 'learner' } }],
        memberships: [],
      });

      const result = await service.login({
        email: 'user@example.com',
        password: 'Password123',
      });

      expect(result.accessToken).toBe('mock_jwt_access_token');
      expect(result.refreshToken).toBeDefined();
      expect(result.user.email).toBe('user@example.com');
    });
  });

  describe('refreshTokens() - Token Rotation & Reuse Detection', () => {
    it('should detect token reuse and revoke entire token family', async () => {
      // Token is marked isRevoked: true
      prisma.refreshToken.findUnique.mockResolvedValue({
        id: 'rt-1',
        tokenHash: 'some_hash',
        userId: 'u-1',
        familyId: 'family-abc',
        isRevoked: true,
        expiresAt: new Date(Date.now() + 100000),
      });

      await expect(service.refreshTokens('compromised_token')).rejects.toThrow(UnauthorizedException);

      // Verify that all tokens in the family and sessions were revoked
      expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
        where: { familyId: 'family-abc' },
        data: { isRevoked: true },
      });
      expect(prisma.session.updateMany).toHaveBeenCalledWith({
        where: { userId: 'u-1' },
        data: { isRevoked: true },
      });
    });
  });
});
