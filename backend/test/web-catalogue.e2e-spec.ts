/**
 * Courses are written on the website and listed by both the website and the phone app. The website publishes
 * them through /internal/catalogue (service key); the phone reads /courses?catalogue=web. A course finished
 * on the website has a certificate in the list the phone reads.
 *
 * Needs the project's PostgreSQL and LEARNING_SERVICE_KEY in backend/.env. The courses are "E2E Catalogue …",
 * removed at the end; what was listed before the run is listed again afterwards.
 *
 * Run: npm run test:e2e -- web-catalogue
 */
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { execFileSync } from 'child_process';
import { join } from 'path';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PlatformPrismaService } from '../src/database/tenant-db';

jest.setTimeout(120_000);

const PASSWORD = 'Aa1!web-catalogue-pw';

describe('One course list for the website and the phone', () => {
  let app: INestApplication;
  let platform: PlatformPrismaService;
  let key: string;
  let listedBefore: string[] = [];
  let token = '';
  let email = '';
  const stamp = Date.now().toString(36);
  const ref = `e2e-catalogue-${stamp}`;
  const other = `e2e-catalogue-other-${stamp}`;
  const category = `E2E Catalogue ${stamp}`;
  const server = () => app.getHttpServer();

  const lesson = (lessonRef: string, number: string, title: string) => ({
    ref: lessonRef,
    number,
    title,
    subtitle: `${title} in short`,
    about: `${title} explained`,
    kind: 'READING',
    minutes: 5,
    durationLabel: '5 min',
    objectives: [`Understand ${title}`],
    topics: [],
    article: [{ type: 'p', text: `The text of ${title}` }],
  });
  const course = (courseRef: string, title: string, lessons: ReturnType<typeof lesson>[]) => ({
    ref: courseRef,
    title,
    subtitle: 'Subtitle',
    summary: 'Summary',
    about: 'About',
    category,
    level: 'BEGINNER',
    durationLabel: '1h',
    hours: 1,
    cover: 'webdev',
    rating: 4.5,
    reviewsCount: 3,
    enrolledLearners: 7,
    instructorName: 'E2E Instructor',
    recommended: false,
    learn: ['One thing'],
    requirements: ['Nothing'],
    modules: [{ number: 1, title: 'Module one', subtitle: '', lessons }],
  });

  const publish = (courses: object[], serviceKey = key) =>
    request(server()).post('/api/v1/internal/catalogue').set('x-service-key', serviceKey).send({ courses });

  const listed = async (auth = '') => {
    const req = request(server()).get('/api/v1/courses?catalogue=web&include=curriculum&limit=100');
    const reply = await (auth ? req.set('authorization', `Bearer ${auth}`) : req);
    expect(reply.status).toBe(200);
    return reply.body.data.items ?? reply.body.data;
  };
  const found = async (courseRef: string, auth = token) => (await listed(auth)).find((c: any) => c.externalRef === courseRef);
  const lessonsOf = (c: any) => c.modules.flatMap((m: any) => m.lessons);

  const records = async () => {
    const reply = await request(server()).get('/api/v1/me/records?limit=1000').set('authorization', `Bearer ${token}`);
    return reply.body.data.records as any[];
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
    listedBefore = (await platform.course.findMany({ where: { webListed: true }, select: { id: true } })).map((c) => c.id);

    email = `antiskip-test-catalogue-${stamp}@example.com`;
    const reply = await request(server()).post('/api/v1/auth/register').send({ email, password: PASSWORD, fullName: 'Catalogue Tester' });
    expect(reply.status).toBe(201);
    token = reply.body.data.accessToken;
  });

  afterAll(async () => {
    await platform.course.deleteMany({ where: { externalRef: { in: [ref, other] } } });
    await platform.courseCategory.deleteMany({ where: { name: category } });
    await platform.course.updateMany({ where: { id: { in: listedBefore } }, data: { webListed: true } });
    await app.close();
    execFileSync('node', [join(__dirname, '..', 'scripts', 'cleanup-test-accounts.mjs')], { stdio: 'ignore' });
  });

  it('lists what the website publishes, with the lessons', async () => {
    const reply = await publish([course(ref, 'E2E Catalogue Course', [lesson('a', '1.1', 'Alpha'), lesson('b', '1.2', 'Beta')])]);
    expect(reply.status).toBe(200);
    expect(reply.body.data.listed).toBe(1);

    const listedCourses = await listed(token);
    expect(listedCourses.map((c: any) => c.externalRef)).toEqual([ref]);
    const [only] = listedCourses;
    expect(only.instructorName).toBe('E2E Instructor');
    expect(only.learnObjectivesJson).toEqual(['One thing']);
    expect(lessonsOf(only).map((l: any) => l.title)).toEqual(['Alpha', 'Beta']);
    expect(lessonsOf(only)[0].articleJson[0].text).toBe('The text of Alpha');

    const categories = await request(server()).get('/api/v1/courses/categories?catalogue=web');
    expect((categories.body.data.items ?? categories.body.data).map((c: any) => c.name)).toEqual([category]);
  });

  it('shows someone who is not signed in the outline only', async () => {
    const [first] = lessonsOf(await found(ref, ''));
    expect(first.title).toBe('Alpha');
    expect(first.articleJson).toBeUndefined();
    expect(first.about).toBeUndefined();
  });

  it('refuses anyone without the service key', async () => {
    const reply = await publish([course(other, 'Not allowed', [])], 'x'.repeat(40));
    expect([401, 403]).toContain(reply.status);
    expect(await platform.course.findUnique({ where: { externalRef: other } })).toBeNull();
  });

  it('keeps a lesson’s id when the course is edited, so progress stays with it', async () => {
    const before = new Map<string, string>(lessonsOf(await found(ref)).map((l: any) => [l.title, l.id]));
    await publish([
      course(ref, 'E2E Catalogue Course, second edition', [
        lesson('new', '1.1', 'Preface'),
        lesson('a', '1.2', 'Alpha'),
        lesson('b', '1.3', 'Beta'),
      ]),
    ]);
    const after = await found(ref);
    expect(after.title).toBe('E2E Catalogue Course, second edition');
    const lessons = lessonsOf(after);
    expect(lessons.map((l: any) => l.title)).toEqual(['Preface', 'Alpha', 'Beta']);
    expect(lessons[1].id).toBe(before.get('Alpha'));
    expect(lessons[2].id).toBe(before.get('Beta'));

    // and a lesson that was removed is gone
    await publish([course(ref, 'E2E Catalogue Course', [lesson('a', '1.1', 'Alpha'), lesson('b', '1.2', 'Beta')])]);
    expect(lessonsOf(await found(ref)).map((l: any) => l.title)).toEqual(['Alpha', 'Beta']);
  });

  it('gives a course finished on the website one certificate, which the phone reads', async () => {
    const reply = await request(server())
      .post('/api/v1/internal/sync/change')
      .set('x-service-key', key)
      .send({ email, completed: { ref, lessons: ['1.1', '1.2'] } });
    expect(reply.status).toBe(200);

    const certificates = async () => (await records()).filter((r) => r.collection === 'certificate' && !r.deleted);
    expect(await certificates()).toHaveLength(1);
    expect((await certificates())[0].data).toMatchObject({
      courseId: `${ref}-web`,
      courseTitle: 'E2E Catalogue Course',
      recipientName: 'Catalogue Tester',
      instructor: 'E2E Instructor',
    });

    const state = await request(server()).post('/api/v1/internal/sync').set('x-service-key', key).send({ email });
    expect(state.status).toBe(200);
    expect(state.body.data.certificates).toEqual([
      expect.objectContaining({ ref, title: 'E2E Catalogue Course', credentialId: expect.stringMatching(/^PR-EC-\d{4}-\d{4}$/) }),
    ]);
    expect(await certificates()).toHaveLength(1);
  });

  it('stops listing a course the website withdraws, without deleting it', async () => {
    await publish([course(other, 'E2E Catalogue Other', [lesson('c', '1.1', 'Gamma')])]);
    expect((await listed(token)).map((c: any) => c.externalRef)).toEqual([other]);
    expect(await platform.course.findUnique({ where: { externalRef: ref } })).toMatchObject({ webListed: false, status: 'PUBLISHED' });
  });
});
