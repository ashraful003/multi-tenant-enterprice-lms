/**
 * The website and the phone app share one person's profile, course progress, bookmarks, settings and
 * notifications. The website writes through /internal/sync (service key); the phone uses its own API
 * (/me/records, /users/profile, /notifications). Each test changes one side and reads the other.
 *
 * Needs the project's PostgreSQL and LEARNING_SERVICE_KEY in backend/.env. Test people are antiskip-test-sync-*,
 * the course "E2E Shared …" and the organization "Test Org …"; scripts/cleanup-test-accounts.mjs removes them.
 *
 * Run: npm run test:e2e -- web-sync
 */
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { execFileSync } from 'child_process';
import { join } from 'path';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PlatformPrismaService } from '../src/database/tenant-db';

jest.setTimeout(120_000);

const PASSWORD = 'Aa1!web-sync-pw';

describe('One set of data for the website and the phone', () => {
  let app: INestApplication;
  let platform: PlatformPrismaService;
  let key: string;
  const stamp = Date.now().toString(36);
  const ref = `e2e-shared-${stamp}`;
  const slug = `${ref}-web`;
  const mail = (label: string) => `antiskip-test-sync-${label}-${stamp}@example.com`;
  const server = () => app.getHttpServer();
  const lesson = new Map<string, string>(); // number -> id

  interface Person {
    id: string;
    email: string;
    token: string;
  }

  const website = (path: string, body: object, serviceKey = key) =>
    request(server()).post(`/api/v1/internal/sync${path}`).set('x-service-key', serviceKey).send(body);

  const sync = async (who: Person, body: object = {}) => {
    const reply = await website('', { email: who.email, knownUserId: who.id, ...body });
    expect(reply.status).toBe(200);
    return reply.body.data;
  };
  const change = async (who: Person, body: object) => {
    const reply = await website('/change', { email: who.email, ...body });
    expect(reply.status).toBe(200);
  };

  const phone = (who: Person, method: 'get' | 'put' | 'post' | 'patch', path: string, body?: object) => {
    const req = request(server())[method](`/api/v1${path}`).set('authorization', `Bearer ${who.token}`);
    return body ? req.send(body) : req;
  };
  const phoneRecords = async (who: Person) => {
    const reply = await phone(who, 'get', '/me/records?limit=1000');
    expect(reply.status).toBe(200);
    return new Map<string, any>(reply.body.data.records.map((r: any) => [`${r.collection}/${r.id}`, r]));
  };
  const phoneSaves = async (who: Person, collection: string, id: string, data: object, deleted = false) => {
    const reply = await phone(who, 'put', '/me/records', {
      records: [{ collection, id, data, deleted, at: new Date().toISOString() }],
    });
    expect(reply.body.data.applied).toBe(1);
  };

  const register = async (label: string, extra: object = {}): Promise<Person> => {
    const email = mail(label);
    const reply = await request(server())
      .post('/api/v1/auth/register')
      .send({ email, password: PASSWORD, fullName: `Sync ${label}`, ...extra });
    expect(reply.status).toBe(201);
    return { email, id: reply.body.data.user.id, token: reply.body.data.accessToken };
  };

  beforeAll(async () => {
    process.env.DAILY_JOBS = 'off';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    await app.init();
    platform = app.get(PlatformPrismaService);
    key = process.env.LEARNING_SERVICE_KEY || '';
    if (key.length < 32) throw new Error('LEARNING_SERVICE_KEY must be set (backend/.env)');

    const category = await platform.courseCategory.findFirstOrThrow();
    const course = await platform.course.create({
      data: {
        externalRef: ref,
        slug,
        title: `E2E Shared ${stamp}`,
        summary: 'shared course',
        about: 'shared course',
        status: 'PUBLISHED',
        categoryId: category.id,
        modules: {
          create: [1, 2].map((number) => ({
            moduleNumber: number,
            position: number,
            title: `Module ${number}`,
            lessons: {
              create: [1, 2].map((n) => ({
                title: `Lesson ${number}.${n}`,
                lessonNumber: `${number}.${n}`,
                position: n,
                kind: 'READING' as const,
              })),
            },
          })),
        },
      },
      include: { modules: { include: { lessons: true } } },
    });
    for (const l of course.modules.flatMap((m) => m.lessons)) lesson.set(l.lessonNumber, l.id);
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
    for (const path of ['', '/change']) {
      const reply = await website(path, { email: mail('nobody') }, 'not-the-key');
      expect(reply.status).toBe(401);
    }
  });

  it('shows the phone what was completed on the website, and the website what was completed on the phone', async () => {
    const person = await register('progress');
    await sync(person, { courses: [{ ref, lessons: ['1.1'], enrolled: true }] });

    let record = (await phoneRecords(person)).get(`progress/${slug}`);
    expect(record.data.completedLessonIds).toEqual([lesson.get('1.1')]);
    expect(record.data.totalLessons).toBe(4);
    expect(record.data.completedAt).toBeNull();
    expect(record.data.learningSeconds).toBe(15 * 60);

    await phoneSaves(person, 'progress', slug, {
      ...record.data,
      completedLessonIds: [lesson.get('1.1'), lesson.get('2.1')],
    });
    const state = await sync(person);
    expect(state.courses.find((c: any) => c.ref === ref).lessons.sort()).toEqual(['1.1', '2.1']);

    // a record that has the lesson but not its time gets the time when the website next asks
    await sync(person, { courses: [{ ref, lessons: ['1.1', '2.1'], enrolled: true }] });
    expect((await phoneRecords(person)).get(`progress/${slug}`).data.learningSeconds).toBe(30 * 60);

    await change(person, { completed: { ref, lessons: ['1.2', '2.2'] } });
    record = (await phoneRecords(person)).get(`progress/${slug}`);
    expect(record.data.learningSeconds).toBe(60 * 60);
    // and today in the phone's weekly chart has what was learned on the website, once
    await change(person, { completed: { ref, lessons: ['1.2'] } });
    const days = [...(await phoneRecords(person)).values()].filter((r) => r.collection === 'activity');
    expect(days.map((r) => r.data.seconds)).toEqual([30 * 60]);
    expect(record.data.completedLessonIds).toHaveLength(4);
    expect(record.data.completedAt).toBeTruthy();

    await change(person, { uncompleted: { ref, lessons: ['2.2'] } });
    record = (await phoneRecords(person)).get(`progress/${slug}`);
    expect(record.data.completedLessonIds).not.toContain(lesson.get('2.2'));
    expect(record.data.learningSeconds).toBe(45 * 60);
    expect(record.data.completedAt).toBeNull();
  });

  it('keeps lessons completed on the phone in the website learning records', async () => {
    const person = await register('records');
    await change(person, { records: [{ courseRef: ref, moduleRef: 'm-1', lessonRef: 'l-1' }] });
    const rows = await platform.learnerLessonRecord.findMany({ where: { userId: person.id } });
    expect(rows).toHaveLength(1);
    expect(rows[0].completedAt).not.toBeNull();
    expect(rows[0].completedVia).toBe('IMPORTED');
  });

  it('shares course bookmarks both ways, including removing one', async () => {
    const person = await register('bookmark');
    await change(person, { bookmark: { ref, on: true } });
    expect((await phoneRecords(person)).get(`bookmark/${slug}`).deleted).toBe(false);

    await phoneSaves(person, 'bookmark', slug, {}, true);
    expect((await sync(person)).bookmarks).toEqual([{ ref, on: false }]);

    // what the website still has from before must not bring it back
    await sync(person, { knownUserId: undefined, first: { bookmarks: [ref] } });
    expect((await phoneRecords(person)).get(`bookmark/${slug}`).deleted).toBe(true);
  });

  it('shares theme, language and e-mail preference without touching the phone-only settings', async () => {
    const person = await register('settings');
    await phoneSaves(person, 'settings', 'app', {
      theme: 'light',
      language: 'en',
      notificationsEnabled: true,
      learning: { emailNotifications: true, dailyGoalMinutes: 45 },
    });
    await change(person, { settings: { theme: 'dark', language: 'bn', emailNotifications: false } });
    const record = (await phoneRecords(person)).get('settings/app');
    expect(record.data).toEqual({
      theme: 'dark',
      language: 'bn',
      notificationsEnabled: true,
      learning: { emailNotifications: false, dailyGoalMinutes: 45 },
    });

    await phoneSaves(person, 'settings', 'app', { ...record.data, theme: 'system' });
    expect((await sync(person)).settings).toEqual({ theme: 'system', language: 'bn', emailNotifications: false });
  });

  it('shares the profile, and the website fills only what is empty the first time', async () => {
    const person = await register('profile');
    await phone(person, 'patch', '/users/profile', { fullName: 'From Phone', location: 'Khulna' });
    const first = await sync(person, {
      knownUserId: undefined,
      first: { profile: { fullName: 'From Web', location: 'Dhaka', bio: 'Written on the web' } },
    });
    expect(first.profile).toMatchObject({ fullName: 'From Phone', location: 'Khulna', bio: 'Written on the web' });

    await change(person, { profile: { fullName: 'Changed On Web', phone: '01700000000', bio: '' }, photo: 'aGVsbG8=' });
    const me = (await phone(person, 'get', '/auth/me')).body.data;
    expect(me).toMatchObject({ fullName: 'Changed On Web', phone: '01700000000', bio: '' });
    expect((await phoneRecords(person)).get('photo/me').data.base64).toBe('aGVsbG8=');

    // a bio cleared later stays cleared: the first-time copy is not taken again
    const later = await sync(person, { first: { profile: { bio: 'old text' } } });
    expect(later.profile.bio).toBe('');
    await change(person, { photo: null });
    expect((await sync(person)).photo).toEqual({ base64: null });
  });

  it('shows a website notice on the phone once, and shares whether it was read', async () => {
    const person = await register('notice');
    const notice = { webRef: `inbox-1-${stamp}`, title: 'From the website', body: 'Hello', category: 'courses' };
    await sync(person, { notices: [notice] });
    await sync(person, { notices: [notice] });
    const listed = (await phone(person, 'get', '/notifications')).body.data.items.filter(
      (n: any) => n.title === notice.title,
    );
    expect(listed).toHaveLength(1);
    expect(listed[0].isRead).toBe(false);

    await phone(person, 'post', `/notifications/${listed[0].id}/read`);
    let mine = (await sync(person)).notifications.find((n: any) => n.webRef === notice.webRef);
    expect(mine.read).toBe(true);

    await change(person, { notification: { id: mine.id, kind: 'server', deleted: true } });
    const after = (await phone(person, 'get', '/notifications')).body.data.items;
    expect(after.map((n: any) => n.id)).not.toContain(mine.id);

    await phoneSaves(person, 'notification', `n-${stamp}`, {
      title: 'Made by the phone',
      message: 'Well done',
      type: 'system',
      createdAt: new Date().toISOString(),
      isRead: false,
    });
    await change(person, { notification: { id: `n-${stamp}`, kind: 'app', read: true } });
    expect((await phoneRecords(person)).get(`notification/n-${stamp}`).data.isRead).toBe(true);
    mine = (await sync(person)).notifications.find((n: any) => n.id === `n-${stamp}`);
    expect(mine).toMatchObject({ kind: 'app', title: 'Made by the phone', body: 'Well done', read: true });
  });

  it("does not show one person's notice to others in the same organization", async () => {
    const org = await platform.organization.create({
      data: { name: `Test Org Sync ${stamp}`, slug: `test-org-sync-${stamp}` },
    });
    const owner = await register('owner');
    const colleague = await register('colleague');
    await platform.organizationMembership.createMany({
      data: [owner, colleague].map((p) => ({ organizationId: org.id, userId: p.id, role: 'learner' })),
    });
    // the way the API's own notices (quiz results, certificates) are written
    const personal = await platform.notification.create({
      data: { title: `Your result ${stamp}`, body: 'private', targetTenantId: org.id, targetUserId: owner.id },
    });

    const seenBy = async (p: Person) =>
      (await sync(p)).notifications.map((n: any) => n.id).includes(personal.id);
    expect(await seenBy(owner)).toBe(true);
    expect(await seenBy(colleague)).toBe(false);
    // /notifications takes the organization from the token, so sign in again after joining
    const signedIn = await request(server())
      .post('/api/v1/auth/login')
      .send({ email: colleague.email, password: PASSWORD });
    const listed = await request(server())
      .get('/api/v1/notifications')
      .set('authorization', `Bearer ${signedIn.body.data.accessToken}`);
    expect(listed.body.data.items.map((n: any) => n.id)).not.toContain(personal.id);
  });
});
