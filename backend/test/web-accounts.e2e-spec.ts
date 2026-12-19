/**
 * One account for the website and the phone app. The website keeps no passwords: it asks the API with its
 * service key (/internal/accounts/*), and the phone signs in at /auth/login with the very same password.
 *
 * Needs the project's PostgreSQL and LEARNING_SERVICE_KEY in backend/.env. Test people are antiskip-test-web-*,
 * test organizations "Test Org …"; scripts/cleanup-test-accounts.mjs removes them afterwards.
 *
 * Run: npm run test:e2e -- web-accounts
 */
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { execFileSync } from 'child_process';
import { join } from 'path';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PlatformPrismaService } from '../src/database/tenant-db';

jest.setTimeout(120_000);

const FIRST = 'Aa1!web-first-pw';
const SECOND = 'Bb2!web-second-pw';

describe('One account for the website and the phone', () => {
  let app: INestApplication;
  let platform: PlatformPrismaService;
  let key: string;
  const stamp = Date.now().toString(36);
  const orgName = `Test Org Web ${stamp}`;
  const otherOrg = `Test Org Web Other ${stamp}`;
  const mail = (label: string) => `antiskip-test-web-${label}-${stamp}@example.com`;
  const server = () => app.getHttpServer();

  const website = (path: string, body: object, serviceKey = key) =>
    request(server()).post(`/api/v1/internal/accounts${path}`).set('x-service-key', serviceKey).send(body);
  const phoneLogin = (email: string, password: string) =>
    request(server()).post('/api/v1/auth/login').send({ email, password });
  const refresh = (refreshToken: string) =>
    request(server()).post('/api/v1/auth/refresh').send({ refreshToken });
  const provision = (email: string, extra: object = {}) =>
    website('/provision', {
      email,
      password: FIRST,
      fullName: 'Provisioned Person',
      role: 'learner',
      tenant: orgName,
      mustChange: true,
      allowExisting: false,
      knownMember: false,
      ...extra,
    });

  beforeAll(async () => {
    process.env.DAILY_JOBS = 'off';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    await app.init();
    platform = app.get(PlatformPrismaService);
    key = process.env.LEARNING_SERVICE_KEY || '';
    if (key.length < 32) throw new Error('LEARNING_SERVICE_KEY must be set (backend/.env)');
  });

  afterAll(async () => {
    await app?.close();
    try {
      execFileSync(process.execPath, ['scripts/cleanup-test-accounts.mjs'], {
        cwd: join(__dirname, '..'),
        stdio: 'ignore',
      });
    } catch {
      // the names above are what the cleanup looks for
    }
  });

  it('is closed to anyone without the service key', async () => {
    for (const path of ['/verify', '/exists', '', '/password', '/provision']) {
      const reply = await website(path, { email: mail('nobody'), password: FIRST }, 'not-the-key');
      expect(reply.status).toBe(401);
      expect(reply.body.error.code).toBe('SERVICE_KEY_REQUIRED');
    }
  });

  it('signs up on the website and signs in on the phone with the same password', async () => {
    const email = mail('webfirst');
    const created = await website('', { email, password: FIRST, fullName: 'Web First' });
    expect(created.status).toBe(201);
    const phone = await phoneLogin(email, FIRST);
    expect(phone.status).toBe(200);
    expect(phone.body.data.user.role).toBe('learner');

    const again = await website('', { email, password: SECOND, fullName: 'Someone Else' });
    expect(again.status).toBe(409);
    expect((await phoneLogin(email, SECOND)).status).toBe(401);
  });

  it('signs up on the phone and signs in on the website with the same password', async () => {
    const email = mail('phonefirst');
    const registered = await request(server())
      .post('/api/v1/auth/register')
      .send({ email, password: FIRST, fullName: 'Phone First' });
    expect(registered.status).toBe(201);

    const seen = await website('/verify', { email: email.toUpperCase(), password: FIRST });
    expect(seen.status).toBe(200);
    expect(seen.body.data).toMatchObject({
      email,
      fullName: 'Phone First',
      role: 'learner',
      organization: null,
      mustChangePassword: false,
    });
    expect((await website('/exists', { email })).body.data.exists).toBe(true);
    expect((await website('/exists', { email: mail('ghost') })).body.data.exists).toBe(false);
  });

  it('refuses a wrong password, a missing account and a suspended account', async () => {
    const email = mail('suspended');
    await website('', { email, password: FIRST, fullName: 'Suspended Person' });
    for (const body of [
      { email, password: SECOND },
      { email: mail('ghost'), password: FIRST },
    ]) {
      const reply = await website('/verify', body);
      expect(reply.status).toBe(401);
      expect(reply.body.error.code).toBe('INVALID_CREDENTIALS');
    }
    await platform.user.update({ where: { email }, data: { status: 'SUSPENDED' } });
    const reply = await website('/verify', { email, password: FIRST });
    expect(reply.status).toBe(401);
    expect(reply.body.error.code).toBe('ACCOUNT_SUSPENDED');
  });

  it('a new password from the website ends the phone’s sign-in and works on the phone', async () => {
    const email = mail('reset');
    await website('', { email, password: FIRST, fullName: 'Reset Person' });
    const before = (await phoneLogin(email, FIRST)).body.data;

    expect((await website('/password', { email, password: SECOND })).status).toBe(200);

    expect((await refresh(before.refreshToken)).status).toBe(401);
    const me = await request(server())
      .get('/api/v1/auth/me')
      .set('authorization', `Bearer ${before.accessToken}`);
    expect(me.status).toBe(401);
    expect((await phoneLogin(email, FIRST)).status).toBe(401);
    expect((await phoneLogin(email, SECOND)).status).toBe(200);
  });

  it('a password changed on the phone ends other devices and keeps this one signed in', async () => {
    const email = mail('change');
    await website('', { email, password: FIRST, fullName: 'Change Person' });
    const thisPhone = (await phoneLogin(email, FIRST)).body.data;
    const otherPhone = (await phoneLogin(email, FIRST)).body.data;

    const changed = await request(server())
      .post('/api/v1/auth/change-password')
      .set('authorization', `Bearer ${thisPhone.accessToken}`)
      .send({ currentPassword: FIRST, newPassword: SECOND });
    expect(changed.status).toBe(200);

    expect((await refresh(otherPhone.refreshToken)).status).toBe(401);
    expect((await refresh(thisPhone.refreshToken)).status).toBe(401);
    expect((await refresh(changed.body.data.refreshToken)).status).toBe(200);
    expect((await website('/verify', { email, password: SECOND })).status).toBe(200);
    expect((await website('/verify', { email, password: FIRST })).status).toBe(401);
  });

  it('a password reset by code ends the phone’s sign-in', async () => {
    const email = mail('forgot');
    await website('', { email, password: FIRST, fullName: 'Forgot Person' });
    const before = (await phoneLogin(email, FIRST)).body.data;
    const env = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development'; // the only mode that hands the code back
    const asked = await request(server()).post('/api/v1/auth/forgot-password').send({ email });
    process.env.NODE_ENV = env;
    const reset = await request(server())
      .post('/api/v1/auth/reset-password')
      .send({ token: asked.body.data.resetToken, newPassword: SECOND });
    expect(reset.status).toBe(200);
    expect((await refresh(before.refreshToken)).status).toBe(401);
    expect((await phoneLogin(email, SECOND)).status).toBe(200);
  });

  it('gives a password to someone the website knows who has no account yet', async () => {
    const email = mail('webonly');
    const unknown = await website('/password', { email, password: FIRST });
    expect(unknown.status).toBe(404);
    const set = await website('/password', {
      email,
      password: FIRST,
      identity: { fullName: 'Web Only', role: 'trainer', tenant: orgName },
    });
    expect(set.status).toBe(200);
    const seen = (await website('/verify', { email, password: FIRST })).body.data;
    expect(seen).toMatchObject({ role: 'trainer', organization: orgName });
  });

  it('an administrator creates a sign-in with a temporary password', async () => {
    const email = mail('invited');
    const created = await provision(email, { role: 'trainer', department: 'QA' });
    expect(created.status).toBe(200);
    expect(created.body.data.created).toBe(true);
    const seen = (await website('/verify', { email, password: FIRST })).body.data;
    expect(seen).toMatchObject({
      role: 'trainer',
      organization: orgName,
      department: 'QA',
      mustChangePassword: true,
    });
    expect((await provision(email)).status).toBe(409);
  });

  it('an administrator only replaces passwords of their own organization', async () => {
    const member = mail('member');
    await provision(member);
    const reply = await provision(member, { password: SECOND, mustChange: false, allowExisting: true });
    expect(reply.status).toBe(200);
    expect(reply.body.data.created).toBe(false);
    expect((await phoneLogin(member, SECOND)).status).toBe(200);

    // the same person, approached from another organization
    const poached = await provision(member, { tenant: otherOrg, allowExisting: true, knownMember: true });
    expect(poached.status).toBe(403);

    // somebody's own account, made on the phone
    const personal = mail('personal');
    await website('', { email: personal, password: FIRST, fullName: 'Personal' });
    const taken = await provision(personal, { password: SECOND, allowExisting: true });
    expect(taken.status).toBe(403);
    expect((await phoneLogin(personal, FIRST)).status).toBe(200);

    // a platform administrator
    const boss = mail('boss');
    await website('/password', {
      email: boss,
      password: FIRST,
      identity: { fullName: 'Boss', role: 'platform_admin' },
    });
    const seized = await provision(boss, { password: SECOND, allowExisting: true, knownMember: true });
    expect(seized.status).toBe(403);
    expect((await phoneLogin(boss, FIRST)).status).toBe(200);
  });
});
