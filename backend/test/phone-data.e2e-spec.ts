/**
 * The phone app's data lives in PostgreSQL (Mobile -> API -> PostgreSQL), and the phone loads it from there.
 *
 * Everything here goes through the real API the way the app does: register, sign in, save a batch of records,
 * read them back on a "second phone", join an organization with its code, use the organization's community.
 * Then the same data is attacked from another person and another organization, at the API and at the database
 * (as proshikhon_app, the role the API connects as).
 *
 * Needs the project's PostgreSQL (npm run db:local -- start). Test people are antiskip-test-phone-*, and
 * scripts/cleanup-test-accounts.mjs removes them afterwards.
 *
 * Run: npm run test:e2e -- phone-data
 */
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { execFileSync } from 'child_process';
import { randomUUID } from 'crypto';
import { join } from 'path';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';
import { PlatformPrismaService } from '../src/database/tenant-db';

jest.setTimeout(120_000);

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';
interface Reply {
  status: number;
  data: any;
  code?: string;
  text: string;
}
interface Person {
  id: string;
  email: string;
  token: string;
  refreshToken: string;
  call: (method: Method, path: string, body?: unknown) => Promise<Reply>;
}

const PASSWORD = 'Aa1!phone-test-pw';
const now = () => new Date().toISOString();

describe('Phone app data in PostgreSQL', () => {
  let app: INestApplication;
  let prisma: PrismaService; // proshikhon_app: bound by Row-Level Security
  let platform: PlatformPrismaService; // proshikhon_platform: sees everything
  const stamp = Date.now().toString(36);
  const server = () => app.getHttpServer();
  let orgA: { id: string; code: string };
  let orgB: { id: string; code: string };
  let alice: Person; // organization A
  let alan: Person; // organization A, a second member
  let bob: Person; // organization B
  let carol: Person; // no organization yet

  const asPerson = (email: string, id: string, token: string, refreshToken: string): Person => ({
    id,
    email,
    token,
    refreshToken,
    call: async (method, path, body) => {
      let req = request(server())[method](`/api/v1${path}`).set('authorization', `Bearer ${token}`);
      if (body !== undefined) req = req.send(body as object);
      const r = await req;
      return {
        status: r.status,
        data: r.body?.data,
        code: r.body?.error?.code,
        text: r.text,
      };
    },
  });

  /** What the app does on its first screen: create an account, then sign in. */
  const register = async (label: string): Promise<Person> => {
    const email = `antiskip-test-phone-${label}-${stamp}@example.com`;
    const created = await request(server())
      .post('/api/v1/auth/register')
      .send({
        email,
        password: PASSWORD,
        fullName: `Phone ${label}`,
        phone: '01711111111',
      });
    if (created.status !== 201) throw new Error(`register ${created.status}: ${created.text}`);
    const login = await request(server()).post('/api/v1/auth/login').send({ email, password: PASSWORD });
    if (login.status !== 200) throw new Error(`login ${login.status}: ${login.text}`);
    const me = await request(server())
      .get('/api/v1/auth/me')
      .set('authorization', `Bearer ${login.body.data.accessToken}`);
    return asPerson(email, me.body.data.id, login.body.data.accessToken, login.body.data.refreshToken);
  };

  const makeOrg = async (label: string) => {
    const org = await platform.organization.create({
      data: {
        name: `Test Org Phone ${label} ${stamp}`,
        slug: `test-org-phone-${label.toLowerCase()}-${stamp}`,
        joinCode: `T${label}${stamp.toUpperCase().padEnd(6, 'X').slice(0, 6)}`.slice(0, 8),
        maxSeats: 50,
      },
    });
    return { id: org.id, code: org.joinCode! };
  };

  /** Runs SQL as proshikhon_app with the person (and tenant) named, the way the API does. */
  const asDb = <T>(ctx: { user?: string | null; tenant?: string | null }, work: (tx: any) => Promise<T>) =>
    prisma.$transaction(async (tx) => {
      if (ctx.user !== undefined)
        await tx.$executeRaw`SELECT set_config('app.current_user_id', ${ctx.user ?? ''}, true)`;
      if (ctx.tenant !== undefined)
        await tx.$executeRaw`SELECT set_config('app.current_tenant_id', ${ctx.tenant ?? ''}, true)`;
      return work(tx);
    });

  beforeAll(async () => {
    process.env.DAILY_JOBS = 'off';
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    await app.init();
    prisma = app.get(PrismaService);
    platform = app.get(PlatformPrismaService);
    [orgA, orgB] = [await makeOrg('A'), await makeOrg('B')];
    [alice, alan, bob, carol] = [
      await register('alice'),
      await register('alan'),
      await register('bob'),
      await register('carol'),
    ];
  });

  afterAll(async () => {
    await app?.close();
    try {
      execFileSync(process.execPath, ['scripts/cleanup-test-accounts.mjs'], {
        cwd: join(__dirname, '..'),
        stdio: 'ignore',
      });
    } catch {
      // the people and organizations carry the antiskip-test / "Test Org" names the cleanup looks for
    }
  });

  // -------------------------------------------------------------------------------------------
  describe('signing out on a phone', () => {
    it('ends the refresh token too, so a stolen copy cannot sign in again', async () => {
      const erin = await register('erin');
      const before = await request(server())
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: erin.refreshToken });
      expect(before.status).toBe(200);
      const next = before.body.data.refreshToken as string;
      const out = await erin.call('post', '/auth/logout', {
        refreshToken: next,
      });
      expect(out.status).toBe(200);
      const after = await request(server()).post('/api/v1/auth/refresh').send({ refreshToken: next });
      expect(after.status).toBe(401);
    });
  });

  // -------------------------------------------------------------------------------------------
  describe('records: save on one phone, load on another', () => {
    const record = (collection: string, id: string, data: object, extra: object = {}) => ({
      collection,
      id,
      data,
      at: now(),
      ...extra,
    });

    it('needs a sign-in', async () => {
      expect((await request(server()).get('/api/v1/me/records')).status).toBe(401);
      expect((await request(server()).put('/api/v1/me/records').send({ records: [] })).status).toBe(401);
    });

    it('saves a batch of every collection the app uses', async () => {
      const course = randomUUID();
      const saved = await alice.call('put', '/me/records', {
        records: [
          record('bookmark', course, { courseId: course, createdAt: now() }),
          record('progress', course, {
            courseId: course,
            completedLessonIds: ['l1', 'l2'],
            learningSeconds: 90,
          }),
          record('activity', '2026-12-15', { seconds: 600 }),
          record('offline', course, {
            courseId: course,
            sizeMb: 120,
            progress: 0.5,
          }),
          record('settings', 'learning', { dailyGoalMinutes: 30 }),
          record('profile', 'me', {
            department: 'Finance',
            jobTitle: 'Analyst',
            employeeId: 'E-42',
          }),
          record('certificate', 'cert-1', {
            courseTitle: 'Safety',
            downloadedAt: now(),
          }),
        ],
      });
      expect(saved.status).toBe(200);
      expect(saved.data).toMatchObject({ applied: 7, stale: 0, rejected: [] });
    });

    it('loads all of it back for the same person on a new phone (a fresh sign-in)', async () => {
      const login = await request(server())
        .post('/api/v1/auth/login')
        .send({ email: alice.email, password: PASSWORD });
      const secondPhone = asPerson(
        alice.email,
        alice.id,
        login.body.data.accessToken,
        login.body.data.refreshToken,
      );
      const loaded = await secondPhone.call('get', '/me/records');
      expect(loaded.status).toBe(200);
      const byCollection = Object.fromEntries(loaded.data.records.map((r: any) => [r.collection, r]));
      expect(Object.keys(byCollection).sort()).toEqual(
        ['activity', 'bookmark', 'certificate', 'offline', 'profile', 'progress', 'settings'].sort(),
      );
      expect(byCollection.progress.data.completedLessonIds).toEqual(['l1', 'l2']);
      expect(byCollection.profile.data.jobTitle).toBe('Analyst');
      expect(loaded.data.hasMore).toBe(false);
      expect(typeof loaded.data.serverTime).toBe('string');
    });

    it('returns only what changed since a moment, and marks removed items', async () => {
      const before = (await alice.call('get', '/me/records')).data.serverTime;
      await new Promise((r) => setTimeout(r, 20));
      const course = randomUUID();
      await alice.call('put', '/me/records', {
        records: [
          record('bookmark', course, { courseId: course }),
          record('activity', '2026-12-15', { seconds: 900 }),
        ],
      });
      const changed = await alice.call('get', `/me/records?since=${encodeURIComponent(before)}`);
      expect(changed.data.records.map((r: any) => `${r.collection}:${r.id}`).sort()).toEqual(
        [`activity:2026-12-15`, `bookmark:${course}`].sort(),
      );
      await new Promise((r) => setTimeout(r, 20));
      const mark = (await alice.call('get', '/me/records')).data.serverTime;
      await alice.call('put', '/me/records', {
        records: [
          record('bookmark', course, {}, { deleted: true, at: new Date(Date.now() + 1).toISOString() }),
        ],
      });
      const gone = await alice.call('get', `/me/records?since=${encodeURIComponent(mark)}`);
      expect(gone.data.records).toEqual([
        expect.objectContaining({
          collection: 'bookmark',
          id: course,
          deleted: true,
        }),
      ]);
    });

    it('keeps the newest change when an older one arrives late', async () => {
      const id = '2026-12-14';
      const newer = new Date(Date.now() - 1000).toISOString();
      const older = new Date(Date.now() - 60_000).toISOString();
      await alice.call('put', '/me/records', {
        records: [record('activity', id, { seconds: 500 }, { at: newer })],
      });
      const late = await alice.call('put', '/me/records', {
        records: [record('activity', id, { seconds: 1 }, { at: older })],
      });
      expect(late.data).toMatchObject({ applied: 0, stale: 1 });
      const read = (await alice.call('get', '/me/records')).data.records.find((r: any) => r.id === id);
      expect(read.data.seconds).toBe(500);
    });

    it('does not let a phone with its clock set to the future win every later change', async () => {
      const id = '2026-12-13';
      const future = new Date(Date.now() + 3 * 24 * 3600_000).toISOString();
      await alice.call('put', '/me/records', {
        records: [record('activity', id, { seconds: 7 }, { at: future })],
      });
      const again = await alice.call('put', '/me/records', {
        records: [record('activity', id, { seconds: 8 }, { at: new Date(Date.now() + 5).toISOString() })],
      });
      expect(again.data.applied).toBe(1);
    });

    it('names a record it cannot accept and still saves the rest of the batch', async () => {
      const ok = randomUUID();
      const res = await alice.call('put', '/me/records', {
        records: [
          record('bookmark', ok, { courseId: ok }),
          record('not_a_collection', 'x', {}),
          record('activity', 'not-a-date', {}),
          record('bookmark', 'has spaces and / slashes', {}),
          record('bookmark', 'big', { blob: 'x'.repeat(5000) }),
        ],
      });
      expect(res.status).toBe(200);
      expect(res.data.applied).toBe(1);
      expect(res.data.rejected.map((r: any) => r.reason).sort()).toEqual(
        ['Invalid id', 'Invalid id', 'Record is too large', 'Unknown collection'].sort(),
      );
    });

    it('refuses a malformed request', async () => {
      expect((await alice.call('put', '/me/records', { records: [] })).status).toBe(400);
      expect(
        (
          await alice.call('put', '/me/records', {
            records: [{ collection: 'bookmark', id: 'a' }],
          })
        ).status,
      ).toBe(400);
      expect((await alice.call('put', '/me/records', {})).status).toBe(400);
      expect((await alice.call('get', '/me/records?since=yesterday')).status).toBe(400);
    });

    it('pages a long list', async () => {
      const records = Array.from({ length: 60 }, (_, i) => record('bookmark', `page-${i}`, { n: i }));
      await alan.call('put', '/me/records', { records: records.slice(0, 30) });
      await alan.call('put', '/me/records', { records: records.slice(30) });
      const first = await alan.call('get', '/me/records?limit=25');
      expect(first.data.records).toHaveLength(25);
      expect(first.data.hasMore).toBe(true);
    });
  });

  // -------------------------------------------------------------------------------------------
  describe('records belong to their owner', () => {
    it("never shows one person another person's records through the API", async () => {
      const seen = (await bob.call('get', '/me/records')).data.records;
      expect(seen).toEqual([]);
      const alicesAfter = (await alice.call('get', '/me/records')).data.records;
      expect(alicesAfter.length).toBeGreaterThan(3);
    });

    it('lets two people keep a record with the same id without touching each other', async () => {
      await bob.call('put', '/me/records', {
        records: [
          {
            collection: 'activity',
            id: '2026-12-15',
            data: { seconds: 11 },
            at: now(),
          },
        ],
      });
      const mine = (await alice.call('get', '/me/records')).data.records.find(
        (r: any) => r.id === '2026-12-15',
      );
      expect(mine.data.seconds).not.toBe(11);
    });

    it('is enforced by the database itself, as the API role', async () => {
      const rowsAsBob: any[] = await asDb({ user: bob.id }, (tx) =>
        tx.$queryRawUnsafe(`SELECT user_id FROM user_records`),
      );
      expect(rowsAsBob.every((r: any) => r.user_id === bob.id)).toBe(true);
      expect(
        await asDb({ user: null }, (tx) => tx.$queryRawUnsafe(`SELECT 1 FROM user_records`)),
      ).toHaveLength(0);
      expect(await asDb({}, (tx) => tx.$queryRawUnsafe(`SELECT 1 FROM user_records`))).toHaveLength(0);
      const total: any[] = await platform.$queryRawUnsafe(
        `SELECT count(*)::int AS n FROM user_records WHERE user_id = $1::uuid`,
        alice.id,
      );
      const asAlice: any[] = await asDb({ user: alice.id }, (tx) =>
        tx.$queryRawUnsafe(`SELECT count(*)::int AS n FROM user_records`),
      );
      expect(asAlice[0].n).toBe(total[0].n);
    });

    it('cannot change, delete or write rows for someone else at the database', async () => {
      const update = await asDb({ user: bob.id }, (tx) =>
        tx.$executeRawUnsafe(`UPDATE user_records SET deleted = true WHERE user_id = '${alice.id}'::uuid`),
      );
      expect(update).toBe(0);
      const remove = await asDb({ user: bob.id }, (tx) =>
        tx.$executeRawUnsafe(`DELETE FROM user_records WHERE user_id = '${alice.id}'::uuid`),
      );
      expect(remove).toBe(0);
      await expect(
        asDb({ user: bob.id }, (tx) =>
          tx.$executeRawUnsafe(
            `INSERT INTO user_records (user_id, collection, record_id, data, client_at) VALUES ('${alice.id}'::uuid, 'bookmark', 'planted', '{}', now())`,
          ),
        ),
      ).rejects.toThrow(/row-level security/i);
      const intact: any[] = await platform.$queryRawUnsafe(
        `SELECT count(*)::int AS n FROM user_records WHERE user_id = $1::uuid AND record_id = 'planted'`,
        alice.id,
      );
      expect(intact[0].n).toBe(0);
    });

    it('keeps forced Row-Level Security with a policy on user_id', async () => {
      const [row]: any[] = await platform.$queryRawUnsafe(`
        SELECT c.relrowsecurity AS rls, c.relforcerowsecurity AS forced,
          (SELECT string_agg(pg_get_expr(p.polqual, p.polrelid), ' ; ') FROM pg_policy p WHERE p.polrelid = c.oid) AS policy
        FROM pg_class c WHERE c.relname = 'user_records' AND c.relkind = 'r'`);
      expect(row.rls).toBe(true);
      expect(row.forced).toBe(true);
      expect(row.policy).toContain('app.current_user_id');
    });

    it('goes away with the account', async () => {
      const dave = await register('dave');
      await dave.call('put', '/me/records', {
        records: [{ collection: 'bookmark', id: 'x', data: {}, at: now() }],
      });
      await platform.user.delete({ where: { id: dave.id } });
      const left: any[] = await platform.$queryRawUnsafe(
        `SELECT count(*)::int AS n FROM user_records WHERE user_id = $1::uuid`,
        dave.id,
      );
      expect(left[0].n).toBe(0);
    });
  });

  // -------------------------------------------------------------------------------------------
  describe('joining an organization with its code', () => {
    it('keeps the code out of the public directory', async () => {
      const directory = await request(server()).get('/api/v1/organizations/directory');
      expect(directory.status).toBe(200);
      const mine = directory.body.data.items.find((o: any) => o.id === orgA.id);
      expect(mine).toBeDefined();
      expect(JSON.stringify(directory.body)).not.toContain(orgA.code);
      expect(mine).not.toHaveProperty('joinCode');
    });

    it('has no organization data for a person who has not joined one', async () => {
      expect((await carol.call('get', '/learner/dashboard')).code).toBe('TENANT_REQUIRED');
      expect((await carol.call('get', '/me/organization')).data.organization).toBeNull();
    });

    it('turns away an unknown code', async () => {
      const res = await carol.call('post', '/me/organization', {
        code: 'NOPE1234',
      });
      expect(res.status).toBe(404);
      expect(res.code).toBe('INVALID_JOIN_CODE');
      expect((await carol.call('post', '/me/organization', { code: 'x' })).status).toBe(400);
    });

    it('lets a person in with the right code, in any letter case', async () => {
      for (const person of [alice, alan]) {
        const res = await person.call('post', '/me/organization', {
          code: ` ${orgA.code.toLowerCase()} `,
        });
        expect(res.status).toBe(200);
        expect(res.data.organization).toMatchObject({ id: orgA.id });
        expect(JSON.stringify(res.data)).not.toContain(orgA.code);
      }
      const bobIn = await bob.call('post', '/me/organization', {
        code: orgB.code,
      });
      expect(bobIn.status).toBe(200);
      expect((await alice.call('get', '/me/organization')).data.organization.id).toBe(orgA.id);
      const org = await platform.organization.findUniqueOrThrow({
        where: { id: orgA.id },
      });
      expect(org.usedSeats).toBe(2);
    });

    it('is idempotent for a member, and refuses a second organization', async () => {
      const again = await alice.call('post', '/me/organization', {
        code: orgA.code,
      });
      expect(again.status).toBe(200);
      expect(
        (
          await platform.organization.findUniqueOrThrow({
            where: { id: orgA.id },
          })
        ).usedSeats,
      ).toBe(2);
      const other = await alice.call('post', '/me/organization', {
        code: orgB.code,
      });
      expect(other.status).toBe(409);
      expect(other.code).toBe('ALREADY_IN_ORGANIZATION');
    });

    it('opens the learning area once the person belongs to an organization', async () => {
      const dash = await alice.call('get', '/learner/dashboard');
      expect(dash.code).not.toBe('TENANT_REQUIRED');
      expect(dash.status).toBe(200);
    });

    it('stops at the seat limit', async () => {
      const small = await platform.organization.create({
        data: {
          name: `Test Org Phone Full ${stamp}`,
          slug: `test-org-phone-full-${stamp}`,
          joinCode: `F${stamp}`.toUpperCase().slice(0, 8),
          maxSeats: 1,
          usedSeats: 1,
        },
      });
      const res = await carol.call('post', '/me/organization', {
        code: small.joinCode,
      });
      expect(res.status).toBe(409);
      expect(res.code).toBe('NO_SEATS_LEFT');
    });

    it('replaces a code when an administrator asks, and the old one stops working', async () => {
      const admin = await register('admin');
      await platform.userRole.deleteMany({ where: { userId: admin.id } });
      const role = await platform.role.findUniqueOrThrow({
        where: { name: 'platform_admin' },
      });
      await platform.userRole.create({
        data: { userId: admin.id, roleId: role.id },
      });
      await platform.user.update({
        where: { id: admin.id },
        data: { isSuperAdmin: true },
      });
      const login = await request(server())
        .post('/api/v1/auth/login')
        .send({ email: admin.email, password: PASSWORD });
      const boss = asPerson(admin.email, admin.id, login.body.data.accessToken, login.body.data.refreshToken);
      const res = await boss.call('post', `/organizations/${orgB.id}/join-code`);
      expect(res.status).toBe(200);
      expect(res.data.joinCode).toMatch(/^[A-Z2-9]{8}$/);
      expect(res.data.joinCode).not.toBe(orgB.code);
      expect((await carol.call('post', '/me/organization', { code: orgB.code })).status).toBe(404);
      // and a learner cannot do it
      expect((await alice.call('post', `/organizations/${orgA.id}/join-code`)).status).toBe(403);
    });
  });

  // -------------------------------------------------------------------------------------------
  describe('the organization community', () => {
    let post: any;

    it('needs an organization', async () => {
      const res = await carol.call('get', '/community/posts');
      expect(res.status).toBe(403);
      expect(res.code).toBe('TENANT_REQUIRED');
    });

    it('lets a member ask a question that everyone in the organization then sees', async () => {
      const created = await alice.call('post', '/community/posts', {
        title: 'How long is the safety course?',
        body: 'Does the video need to be watched twice?',
        tags: ['safety', 'video'],
      });
      expect(created.status).toBe(201);
      post = created.data.post;
      expect(post).toMatchObject({
        authorId: alice.id,
        authorName: 'Phone alice',
        type: 'question',
        isAnswered: false,
        likedBy: [],
      });
      const list = await alan.call('get', '/community/posts');
      expect(list.data.items.map((p: any) => p.id)).toContain(post.id);
    });

    it("keeps one organization's posts from another", async () => {
      expect((await bob.call('get', '/community/posts')).data.items.map((p: any) => p.id)).not.toContain(
        post.id,
      );
      expect(
        (
          await bob.call('post', `/community/posts/${post.id}/like`, {
            liked: true,
          })
        ).status,
      ).toBe(404);
      expect(
        (
          await bob.call('patch', `/community/posts/${post.id}`, {
            isAnswered: true,
          })
        ).status,
      ).toBe(404);
      const row = await platform.communityPost.findUniqueOrThrow({
        where: { id: post.id },
      });
      expect(row.likedBy).toEqual([]);
      expect(row.isAnswered).toBe(false);
    });

    it('counts a like once per person and lets it be taken back', async () => {
      const first = await alan.call('post', `/community/posts/${post.id}/like`, { liked: true });
      const second = await alan.call('post', `/community/posts/${post.id}/like`, { liked: true });
      expect(first.data.post.likedBy).toEqual([alan.id]);
      expect(second.data.post.likedBy).toEqual([alan.id]);
      const both = await alice.call('post', `/community/posts/${post.id}/like`, { liked: true });
      expect(both.data.post.likedBy.sort()).toEqual([alan.id, alice.id].sort());
      const undone = await alan.call('post', `/community/posts/${post.id}/like`, { liked: false });
      expect(undone.data.post.likedBy).toEqual([alice.id]);
    });

    it('keeps every like when two people like at the same moment', async () => {
      const racing = await alice.call('post', '/community/posts', {
        title: 'Race',
        body: 'Two likes at once',
      });
      const id = racing.data.post.id;
      await Promise.all([
        alice.call('post', `/community/posts/${id}/like`, { liked: true }),
        alan.call('post', `/community/posts/${id}/like`, { liked: true }),
      ]);
      const row = await platform.communityPost.findUniqueOrThrow({
        where: { id },
      });
      expect(row.likedBy.sort()).toEqual([alan.id, alice.id].sort());
    });

    it('lets only the author (or a trainer) mark a question answered', async () => {
      expect(
        (
          await alan.call('patch', `/community/posts/${post.id}`, {
            isAnswered: true,
          })
        ).status,
      ).toBe(403);
      const ok = await alice.call('patch', `/community/posts/${post.id}`, {
        isAnswered: true,
      });
      expect(ok.status).toBe(200);
      expect(ok.data.post.isAnswered).toBe(true);
    });

    it('keeps announcements for trainers and administrators', async () => {
      const res = await alice.call('post', '/community/posts', {
        title: 'Everyone listen',
        body: 'x',
        type: 'announcement',
      });
      expect(res.status).toBe(403);
    });

    it('validates what is posted', async () => {
      expect(
        (
          await alice.call('post', '/community/posts', {
            title: 'a',
            body: 'ok',
          })
        ).status,
      ).toBe(400);
      expect(
        (
          await alice.call('post', '/community/posts', {
            title: 'Fine title',
            body: '',
          })
        ).status,
      ).toBe(400);
      expect(
        (
          await alice.call('post', '/community/posts/not-a-uuid/like', {
            liked: true,
          })
        ).status,
      ).toBe(400);
      expect(
        (
          await alice.call('post', `/community/posts/${randomUUID()}/like`, {
            liked: true,
          })
        ).status,
      ).toBe(404);
    });

    it('is enforced by the database: no tenant, no posts', async () => {
      expect(
        await asDb({ tenant: null }, (tx) => tx.$queryRawUnsafe(`SELECT 1 FROM community_posts`)),
      ).toHaveLength(0);
      const asB: any[] = await asDb({ tenant: orgB.id }, (tx) =>
        tx.$queryRawUnsafe(`SELECT id FROM community_posts WHERE id = '${post.id}'::uuid`),
      );
      expect(asB).toHaveLength(0);
      const asA: any[] = await asDb({ tenant: orgA.id }, (tx) =>
        tx.$queryRawUnsafe(`SELECT id FROM community_posts WHERE id = '${post.id}'::uuid`),
      );
      expect(asA).toHaveLength(1);
    });
  });

  // -------------------------------------------------------------------------------------------
  describe('notifications', () => {
    it('lets a person remove one from their own list, and only theirs', async () => {
      const note = await platform.notification.create({
        data: {
          title: 'Phone test',
          body: 'hello',
          targetUserId: alice.id,
          targetRole: 'all',
          targetTenantId: 'all',
        },
      });
      const seeIds = async (p: Person) =>
        (await p.call('get', '/notifications')).data.items.map((n: any) => n.id);
      expect(await seeIds(alice)).toContain(note.id);
      expect((await alice.call('delete', `/notifications/${note.id}`)).status).toBe(200);
      expect(await seeIds(alice)).not.toContain(note.id);
      expect((await alice.call('delete', `/notifications/${randomUUID()}`)).status).toBe(404);

      const shared = await platform.notification.create({
        data: {
          title: 'For everyone',
          body: 'hello all',
          targetRole: 'all',
          targetTenantId: 'all',
          isBroadcast: true,
        },
      });
      await alice.call('delete', `/notifications/${shared.id}`);
      expect(await seeIds(alice)).not.toContain(shared.id);
      expect(await seeIds(bob)).toContain(shared.id);
      await platform.notification.delete({ where: { id: shared.id } });
    });
  });
});
