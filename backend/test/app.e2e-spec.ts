import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('PROSHIKHON LMS Backend (E2E Tests)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Health Probes', () => {
    it('GET /api/v1/health should return 200 with liveness status', () => {
      return request(app.getHttpServer())
        .get('/api/v1/health')
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data.status).toBe('ok');
          expect(res.body.meta).toHaveProperty('requestId');
        });
    });
  });

  describe('Validation & Error Standard Format', () => {
    it('POST /api/v1/auth/login with invalid email should return 400 with VALIDATION_ERROR envelope', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'not-an-email', password: '' })
        .expect(400)
        .expect((res) => {
          expect(res.body.success).toBe(false);
          expect(res.body.error).toHaveProperty('code');
          expect(res.body.meta).toHaveProperty('requestId');
        });
    });
  });

  describe('Course Catalog (Public)', () => {
    it('GET /api/v1/courses should return paginated course list', () => {
      return request(app.getHttpServer())
        .get('/api/v1/courses')
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(Array.isArray(res.body.data)).toBe(true);
          expect(res.body.meta).toHaveProperty('page');
          expect(res.body.meta).toHaveProperty('total');
        });
    });

    it('GET /api/v1/courses/categories should return category list', () => {
      return request(app.getHttpServer())
        .get('/api/v1/courses/categories')
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(Array.isArray(res.body.data.items)).toBe(true);
        });
    });
  });

  describe('Authentication & Protected Routes', () => {
    it('GET /api/v1/users/profile without Bearer token should return 401 AUTH_REQUIRED', () => {
      return request(app.getHttpServer())
        .get('/api/v1/users/profile')
        .expect(401)
        .expect((res) => {
          expect(res.body.success).toBe(false);
          expect(res.body.error.code).toBe('AUTH_REQUIRED');
        });
    });
  });
});
