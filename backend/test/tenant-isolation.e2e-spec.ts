/**
 * Cross-tenant penetration suite (Proposal §8.2, §9.2 and Sprint 6).
 *
 * Two organisations are built through the real API (uploads, course, quiz, written answers, a
 * graded certificate, an offline device), then each is attacked from the other with its own valid
 * tokens, at three layers:
 *
 *   1. the API: every route that takes a tenant-owned id, plus the list routes;
 *   2. the database, as the role the API uses (`proshikhon_app`), table by table;
 *   3. signed media links: forged, altered, expired and cross-prefix.
 *
 * It needs the project's PostgreSQL (npm run db:local -- start) and the FFmpeg / Poppler tools the
 * upload pipeline uses. What it creates is removed afterwards (scripts/cleanup-test-accounts.mjs).
 *
 * Run: npm run test:e2e -- tenant-isolation
 */
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { execFileSync } from 'child_process';
import { createHmac, randomUUID } from 'crypto';
import { readFileSync } from 'fs';
import { join } from 'path';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';
import { PlatformPrismaService } from '../src/database/tenant-db';
import { signGrant } from '../src/modules/media/media-signing';
import { signBatch } from '../src/modules/playback/offline.rules';

jest.setTimeout(420_000);

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';
interface Reply {
  status: number;
  body: any;
  data: any;
  code?: string;
  text: string;
}
interface Actor {
  id: string;
  email: string;
  call: (method: Method, path: string, body?: unknown) => Promise<Reply>;
}
interface Tenant {
  label: string;
  org: string;
  id: string;
  admin: Actor;
  trainer: Actor;
  learner: Actor;
  courseId: string;
  moduleId: string;
  segmentId: string;
  assetId: string;
  pdfAssetId: string;
  slideId: string;
  quizId: string;
  questionIds: string[];
  attemptId: string;
  responseId: string;
  jobRoleId: string;
  assignmentId: string;
  hlsUrl: string;
  device: { id: string; secret: string };
  certificate?: string;
}

/** Every table that has a tenant_id column; a new one fails the audit until it is listed here. */
const TENANT_TABLES = [
  'certificates',
  'community_posts',
  'document_slides',
  'job_roles',
  'media_assets',
  'module_segments',
  'offline_devices',
  'offline_sync_batches',
  'playback_audit_logs',
  'playback_sessions',
  'quiz_attempts',
  'quiz_questions',
  'quiz_responses',
  'role_module_assignments',
  'section_quizzes',
  'segment_progress',
  'user_enrollments',
  'user_job_roles',
];

/** Tables that must hold rows for both tenants, or "nothing leaked" would prove nothing. */
const MUST_BE_POPULATED = [
  'document_slides',
  'job_roles',
  'media_assets',
  'module_segments',
  'offline_devices',
  'offline_sync_batches',
  'playback_sessions',
  'quiz_attempts',
  'quiz_questions',
  'quiz_responses',
  'role_module_assignments',
  'section_quizzes',
  'segment_progress',
  'user_enrollments',
  'user_job_roles',
];

// a one-pixel PNG: the smallest picture the server accepts as an attachment
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWQz9wAAAABJRU5ErkJggg==',
  'base64',
);
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('Cross-tenant isolation (Proposal §9.2)', () => {
  let app: INestApplication;
  let prisma: PrismaService; // the API's own connection: proshikhon_app, bound by RLS
  let platform: PlatformPrismaService; // proshikhon_platform: sees everything, used to look and clean
  let serviceKey: string;
  const stamp = Date.now().toString(36);
  let A: Tenant;
  let B: Tenant;
  const fixtures = join(__dirname, '../../web/e2e/fixtures');
  const server = () => app.getHttpServer();

  // ---------------------------------------------------------------------------------------------
  // helpers
  // ---------------------------------------------------------------------------------------------
  const actor = async (label: string, role: string, name: string, org: string): Promise<Actor> => {
    const email = `antiskip-test-iso-${label}@example.com`;
    const res = await request(server())
      .post('/api/v1/internal/auth/token')
      .set('x-service-key', serviceKey)
      .send({ email, fullName: name, role, tenant: org });
    if (res.status !== 200) throw new Error(`token ${res.status}: ${res.text}`);
    const accessToken = res.body.data.accessToken as string;
    return {
      id: res.body.data.userId,
      email,
      call: async (method, path, body) => {
        let req = request(server())[method](`/api/v1${path}`).set('authorization', `Bearer ${accessToken}`);
        const multipart = (body as any)?.__multipart;
        if (multipart) {
          for (const [name, value] of Object.entries(multipart.fields ?? {}))
            req = req.field(name, value as string);
          req = req.attach(multipart.field, Buffer.from(multipart.content), multipart.filename);
        } else if (body !== undefined) req = req.send(body as object);
        const r = await req;
        return {
          status: r.status,
          body: r.body,
          data: r.body?.data,
          code: r.body?.error?.code,
          text: r.text,
        };
      },
    };
  };

  const upload = async (owner: Actor, file: string, mime: string) => {
    const bytes = readFileSync(join(fixtures, file));
    const init = await owner.call('post', '/trainer/media/upload-init', {
      filename: file,
      mimeType: mime,
      sizeBytes: bytes.length,
    });
    if (init.status !== 201) throw new Error(`upload-init ${init.status}: ${init.text}`);
    const url = new URL(init.data.parts[0].url);
    const put = await request(server())
      .put(url.pathname + url.search)
      .set('content-type', 'application/octet-stream')
      .send(bytes);
    if (put.status !== 200) throw new Error(`upload part ${put.status}: ${put.text}`);
    const done = await owner.call('post', `/trainer/media/${init.data.assetId}/complete`, {
      uploadId: init.data.uploadId,
      parts: [{ partNumber: 1, etag: put.headers.etag }],
    });
    if (done.status >= 300) throw new Error(`upload complete ${done.status}: ${done.text}`);
    for (let i = 0; i < 120; i++) {
      const asset = await owner.call('get', `/trainer/media/${init.data.assetId}`);
      if (asset.data?.status === 'READY') return asset.data;
      if (asset.data?.status === 'FAILED') throw new Error(`processing of ${file} failed: ${asset.text}`);
      await sleep(1000);
    }
    throw new Error(`processing of ${file} timed out`);
  };

  const watchSegment = async (learner: Actor, segmentId: string, seconds = 8) => {
    const session = await learner.call('post', `/learner/segments/${segmentId}/session`);
    if (session.status !== 200 && session.status !== 201)
      throw new Error(`session ${session.status}: ${session.text}`);
    for (let seq = 1, from = 0; from < seconds; seq++, from += 2) {
      await sleep(2000);
      const beat = await learner.call('post', `/learner/segments/${segmentId}/heartbeat`, {
        playSessionId: session.data.playSessionId,
        seq,
        rangeStart: from,
        rangeEnd: from + 2,
        playbackRate: 1,
        isTabVisible: true,
      });
      if (beat.status !== 200 && beat.status !== 201)
        throw new Error(`heartbeat ${beat.status}: ${beat.text}`);
    }
    return session.data;
  };

  /** A tenant with a published course, a checkpoint quiz with a written answer, a PDF, a job role and a phone. */
  const build = async (label: 'A' | 'B'): Promise<Tenant> => {
    const tag = `ISO-${label}-${stamp}`;
    const org = `Test Org ${tag}`;
    const lower = tag.toLowerCase();
    const [admin, trainer, learner] = await Promise.all([
      actor(`${lower}-admin`, 'org_admin', `${tag} Admin`, org),
      actor(`${lower}-trainer`, 'trainer', `${tag} Trainer`, org),
      actor(`${lower}-learner`, 'learner', `${tag} Learner`, org),
    ]);
    const id = (await platform.organization.findFirst({ where: { name: org }, select: { id: true } })).id;

    const course = (await trainer.call('post', '/trainer/courses', { title: `${tag} e2e course` })).data;
    const section = (
      await trainer.call('post', `/trainer/courses/${course.id}/modules`, { title: `${tag} section` })
    ).data;
    const video = await upload(trainer, 'clip-24s.mp4', 'video/mp4');
    const saved = await trainer.call('put', `/trainer/modules/${section.id}/segments`, {
      segments: [{ mediaAssetId: video.id, title: `${tag} segment`, startSec: 0, endSec: 8 }],
    });
    if (saved.status !== 200) throw new Error(`segments ${saved.status}: ${saved.text}`);
    const segmentId = (await trainer.call('get', `/trainer/courses/${course.id}`)).data.modules[0].segments[0]
      .id;
    const quiz = await trainer.call('put', `/trainer/segments/${segmentId}/quiz`, {
      title: `${tag} quiz`,
      questions: [
        {
          type: 'mcq_single',
          prompt: `${tag} which is red?`,
          options: [
            { id: 'a', text: 'Blue' },
            { id: 'b', text: 'Red' },
          ],
          correctOptionId: 'b',
        },
        {
          type: 'written_descriptive',
          prompt: `${tag} describe your route`,
          minWords: 3,
          rubric: [{ criterion: 'Route', maxPoints: 5 }],
        },
      ],
    });
    if (quiz.status !== 200) throw new Error(`quiz ${quiz.status}: ${quiz.text}`);
    const pdf = await upload(trainer, 'three-pages.pdf', 'application/pdf');
    const published = await trainer.call('post', `/trainer/courses/${course.id}/publish`);
    if (published.status >= 300) throw new Error(`publish ${published.status}: ${published.text}`);

    const job = await admin.call('post', '/job-roles', {
      code: `ISO-${label}-${stamp}`.slice(0, 60),
      title: `${tag} role`,
    });
    const assignment = await admin.call('post', '/role-assignments', {
      jobRoleId: job.data.id,
      courseId: course.id,
    });
    await admin.call('put', `/job-roles/users/${learner.id}`, {
      jobRoleIds: [job.data.id],
      primaryJobRoleId: job.data.id,
    });
    await learner.call('post', `/learner/courses/${course.id}/enroll`);

    const device = { id: `phone-iso-${label.toLowerCase()}-${stamp}`, secret: '' };
    device.secret = (
      await learner.call('post', '/learner/offline-telemetry/devices', { deviceId: device.id })
    ).data.secret;
    return {
      label: tag,
      org,
      id,
      admin,
      trainer,
      learner,
      courseId: course.id,
      moduleId: section.id,
      segmentId,
      assetId: video.id,
      pdfAssetId: pdf.id,
      slideId: pdf.slides[0].id,
      quizId: quiz.data.id,
      questionIds: quiz.data.questions.map((q: any) => q.id),
      attemptId: '',
      responseId: '',
      jobRoleId: job.data.id,
      assignmentId: assignment.data?.id,
      hlsUrl: '',
      device,
    };
  };

  /** Watches the segment, hands in the quiz (written answer included) and records one offline batch. */
  const useCourse = async (t: Tenant) => {
    const session = await watchSegment(t.learner, t.segmentId);
    t.hlsUrl = session.media.hlsUrl;
    const paper = (await t.learner.call('post', `/learner/quizzes/${t.quizId}/attempts`)).data;
    t.attemptId = paper.attemptId;
    t.questionIds = paper.questions.map((q: any) => q.id);
    const responses = paper.questions.map((q: any) => ({
      questionId: q.id,
      response:
        q.type === 'mcq_single' ? { optionId: 'b' } : { text: 'Leave by the north stairs and wait outside.' },
    }));
    const submitted = await t.learner.call(
      'post',
      `/learner/quizzes/${t.quizId}/attempts/${paper.attemptId}/submit`,
      { responses },
    );
    if (submitted.status !== 200 && submitted.status !== 201)
      throw new Error(`submit ${submitted.status}: ${submitted.text}`);

    const batchId = randomUUID();
    const entries = [
      {
        segmentId: t.segmentId,
        session: 'iso-run',
        seq: 1,
        startMs: 0,
        endMs: 1000,
        rateMilli: 1000,
        monoStartMs: 0,
        monoEndMs: 1000,
      },
    ];
    const sync = await t.learner.call('post', '/learner/offline-telemetry/sync', {
      deviceId: t.device.id,
      batchId,
      entries,
      signature: signBatch(t.device.secret, t.device.id, batchId, entries as any),
    });
    if (sync.status !== 200 && sync.status !== 201)
      throw new Error(`offline sync ${sync.status}: ${sync.text}`);
  };

  /** Marks the written answer of tenant A's learner so a certificate is issued. */
  const gradeAndCertify = async (t: Tenant) => {
    const queue = (await t.trainer.call('get', '/trainer/grading-queue')).data;
    const item = queue.find((i: any) => i.course.id === t.courseId);
    if (!item) throw new Error(`no answer waiting in the queue of ${t.label}`);
    t.responseId = item.responseId;
    const graded = await t.trainer.call('post', `/trainer/grading-queue/${item.responseId}/grade`, {
      decision: 'graded',
      rubricScores: [{ criterion: 'Route', pointsAwarded: 5, maxPoints: 5 }],
    });
    if (graded.status !== 200 && graded.status !== 201)
      throw new Error(`grade ${graded.status}: ${graded.text}`);
    for (let i = 0; i < 40 && !t.certificate; i++) {
      t.certificate = (await t.learner.call('get', '/learner/certificates')).data?.items?.[0]
        ?.certificateNumber;
      if (!t.certificate) await sleep(500);
    }
    if (!t.certificate) throw new Error('no certificate was issued');
  };

  const asTenant = <T>(tenantId: string | null, work: (tx: any) => Promise<T>): Promise<T> =>
    prisma.$transaction(async (tx) => {
      if (tenantId !== null)
        await tx.$executeRaw`SELECT set_config('app.current_tenant_id', ${tenantId}, true)`;
      return work(tx);
    });
  const count = async (tx: any, table: string, where = '') => {
    const rows = await tx.$queryRawUnsafe(`SELECT count(*)::int AS n FROM "${table}" ${where}`);
    return rows[0].n as number;
  };
  /** Runs [work] and always rolls the transaction back, returning what it saw or the error it hit. */
  const rolledBack = async (tenantId: string | null, work: (tx: any) => Promise<unknown>) => {
    const abort = new Error('rollback');
    let outcome: { value?: unknown; error?: any } = {};
    await asTenant(tenantId, async (tx) => {
      try {
        outcome.value = await work(tx);
      } catch (error) {
        outcome.error = error;
      }
      throw abort;
    }).catch((e) => {
      if (e !== abort) throw e;
    });
    return outcome;
  };

  // ---------------------------------------------------------------------------------------------
  beforeAll(async () => {
    process.env.DAILY_JOBS = 'off';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    await app.init();
    prisma = app.get(PrismaService);
    platform = app.get(PlatformPrismaService);
    serviceKey = process.env.LEARNING_SERVICE_KEY || '';
    if (serviceKey.length < 32) throw new Error('LEARNING_SERVICE_KEY must be set (backend/.env)');

    [A, B] = await Promise.all([build('A'), build('B')]);
    await Promise.all([useCourse(A), useCourse(B)]);
    await gradeAndCertify(A); // A has a certificate and a graded answer; B keeps its answer waiting
    const waiting = (await B.trainer.call('get', '/trainer/grading-queue')).data.find(
      (i: any) => i.course.id === B.courseId,
    );
    B.responseId = waiting.responseId;
  });

  afterAll(async () => {
    await app?.close();
    try {
      execFileSync(process.execPath, ['scripts/cleanup-test-accounts.mjs'], {
        cwd: join(__dirname, '..'),
        stdio: 'ignore',
      });
    } catch {
      // the data carries the "Test Org" / antiskip-test names the cleanup script looks for
    }
  });

  // ---------------------------------------------------------------------------------------------
  describe('the database, as the API role', () => {
    it('lists every table with a tenant_id, each with forced Row-Level Security and a tenant policy', async () => {
      const rows: any[] = await platform.$queryRawUnsafe(`
        SELECT c.relname AS tbl, c.relrowsecurity AS rls, c.relforcerowsecurity AS forced,
          COALESCE((SELECT string_agg(pg_get_expr(p.polqual, p.polrelid), ' ; ') FROM pg_policy p
                    WHERE p.polrelid = c.oid AND p.polcmd = '*'), '') AS tenant_policy,
          COALESCE((SELECT string_agg(pg_get_expr(p.polwithcheck, p.polrelid), ' ; ') FROM pg_policy p
                    WHERE p.polrelid = c.oid AND p.polcmd = '*'), '') AS tenant_check
        FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public' AND c.relkind = 'r'
          AND EXISTS (SELECT 1 FROM information_schema.columns k
                      WHERE k.table_schema = 'public' AND k.table_name = c.relname AND k.column_name = 'tenant_id')
        ORDER BY 1`);
      expect(rows.map((r) => r.tbl)).toEqual([...TENANT_TABLES].sort());
      for (const r of rows) {
        expect({ table: r.tbl, rls: r.rls, forced: r.forced }).toEqual({
          table: r.tbl,
          rls: true,
          forced: true,
        });
        expect(r.tenant_policy).toContain('app.current_tenant_id');
        expect(r.tenant_check).toContain('app.current_tenant_id');
      }
    });

    it('connects as a role with no way around the policies', async () => {
      const [me]: any[] = await prisma.$queryRawUnsafe(
        `SELECT current_user AS name, r.rolsuper, r.rolbypassrls FROM pg_roles r WHERE r.rolname = current_user`,
      );
      expect(me.name).toBe('proshikhon_app');
      expect(me.rolsuper).toBe(false);
      expect(me.rolbypassrls).toBe(false);
      const owned: any[] = await prisma.$queryRawUnsafe(
        `SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tableowner = current_user`,
      );
      expect(owned).toEqual([]); // not an owner of anything
    });

    it('cannot switch the protection off', async () => {
      const attempts = [
        `ALTER TABLE module_segments DISABLE ROW LEVEL SECURITY`,
        `ALTER TABLE module_segments NO FORCE ROW LEVEL SECURITY`,
        `DROP POLICY tenant_isolation_module_segments ON module_segments`,
        `CREATE POLICY everyone ON module_segments FOR SELECT USING (true)`,
        `SET ROLE proshikhon_platform`,
        `SET LOCAL session_replication_role = replica`,
        `ALTER ROLE proshikhon_app BYPASSRLS`,
      ];
      for (const sql of attempts) {
        const outcome = await rolledBack(A.id, (tx) => tx.$executeRawUnsafe(sql));
        expect({ sql, refused: !!outcome.error }).toEqual({ sql, refused: true });
      }
      // turning row_security off makes a restricted query fail instead of showing everything
      const off = await rolledBack(A.id, async (tx) => {
        await tx.$executeRawUnsafe(`SET LOCAL row_security = off`);
        return tx.$queryRawUnsafe(`SELECT count(*) FROM module_segments`);
      });
      expect(off.error).toBeDefined();
    });

    it('is populated for both tenants, so "nothing leaked" means something', async () => {
      for (const table of MUST_BE_POPULATED) {
        for (const t of [A, B]) {
          const [{ n }]: any[] = await platform.$queryRawUnsafe(
            `SELECT count(*)::int AS n FROM "${table}" WHERE tenant_id = $1::uuid`,
            t.id,
          );
          expect({ table, tenant: t.label, populated: n > 0 }).toEqual({
            table,
            tenant: t.label,
            populated: true,
          });
        }
      }
      const certificates: any[] = await platform.$queryRawUnsafe(
        `SELECT count(*)::int AS n FROM certificates WHERE tenant_id = $1::uuid`,
        A.id,
      );
      expect(certificates[0].n).toBe(1);
    });

    describe.each(TENANT_TABLES)('%s', (table) => {
      const populated = async (tenant: Tenant) => {
        const [{ n }]: any[] = await platform.$queryRawUnsafe(
          `SELECT count(*)::int AS n FROM "${table}" WHERE tenant_id = $1::uuid`,
          tenant.id,
        );
        return n as number;
      };

      it('shows each tenant its own rows and none of the other', async () => {
        for (const [me, other] of [
          [A, B],
          [B, A],
        ]) {
          const mine = await populated(me);
          const seen = await asTenant(me.id, async (tx) => ({
            all: await count(tx, table),
            others: await count(tx, table, `WHERE tenant_id = '${other.id}'::uuid`),
            own: await count(tx, table, `WHERE tenant_id = '${me.id}'::uuid`),
          }));
          expect(seen).toEqual({ all: mine, others: 0, own: mine });
        }
      });

      it('shows nothing with no tenant named, an empty one, or a made-up one', async () => {
        expect(await asTenant(null, (tx) => count(tx, table))).toBe(0);
        expect(await asTenant('', (tx) => count(tx, table))).toBe(0);
        const unknown = await rolledBack(randomUUID(), (tx) => count(tx, table));
        expect(unknown.value).toBe(0);
        const garbage = await rolledBack("x'; SELECT 1 --", (tx) => count(tx, table));
        expect(garbage.value === 0 || !!garbage.error).toBe(true); // refuses, or shows nothing: never rows
      });

      it("cannot change or delete the other tenant's rows", async () => {
        const update = await rolledBack(B.id, (tx) =>
          tx.$executeRawUnsafe(
            `UPDATE "${table}" SET tenant_id = tenant_id WHERE tenant_id = '${A.id}'::uuid`,
          ),
        );
        expect(update.value === 0 || /permission denied/i.test(String(update.error?.message))).toBe(true);
        const remove = await rolledBack(B.id, (tx) =>
          tx.$executeRawUnsafe(`DELETE FROM "${table}" WHERE tenant_id = '${A.id}'::uuid`),
        );
        expect(remove.value === 0 || /permission denied/i.test(String(remove.error?.message))).toBe(true);
        // and nothing was removed behind the transaction's back
        const [{ n }]: any[] = await platform.$queryRawUnsafe(
          `SELECT count(*)::int AS n FROM "${table}" WHERE tenant_id = $1::uuid`,
          A.id,
        );
        expect(n).toBe(await populated(A));
      });

      it('cannot move its own rows into the other tenant', async () => {
        if ((await populated(B)) === 0) return;
        const move = await rolledBack(B.id, (tx) =>
          tx.$executeRawUnsafe(
            `UPDATE "${table}" SET tenant_id = '${A.id}'::uuid WHERE tenant_id = '${B.id}'::uuid`,
          ),
        );
        expect(String(move.error?.message ?? move.error)).toMatch(/row-level security|violates/i);
      });

      it('cannot copy rows in as the other tenant, or with none named', async () => {
        if ((await populated(B)) === 0) return;
        // a copy of one of B's rows with the tenant changed: refused whatever the context
        const columns: any[] = await platform.$queryRawUnsafe(
          `SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1 ORDER BY ordinal_position`,
          table,
        );
        const list = columns.map((c) => `"${c.column_name}"`);
        const values = list.map((c) => (c === '"tenant_id"' ? `'${A.id}'::uuid` : c));
        const copy = (tenant: string | null) =>
          rolledBack(tenant, (tx) =>
            tx.$executeRawUnsafe(
              `INSERT INTO "${table}" (${list.join(',')}) SELECT ${values.join(',')} FROM "${table}" WHERE tenant_id = '${B.id}'::uuid LIMIT 1`,
            ),
          );
        const asB = await copy(B.id);
        expect(String(asB.error?.message ?? asB.error)).toMatch(/row-level security|violates|duplicate/i);
        const none = await copy(null);
        // with no tenant named the source rows are invisible, so nothing can be copied at all
        expect(none.value === 0 || !!none.error).toBe(true);
      });
    });

    describe('certificates', () => {
      it('is readable by number alone, one row, read-only, and not by guessing', async () => {
        const readByCode = async (code: string, tenant: string | null) =>
          rolledBack(tenant, async (tx) => {
            await tx.$executeRaw`SELECT set_config('app.verify_code', ${code}, true)`;
            return tx.$queryRawUnsafe(`SELECT "certificateCode" FROM certificates`);
          });
        expect((await readByCode(A.certificate!, null)).value).toEqual([{ certificateCode: A.certificate }]);
        expect((await readByCode(A.certificate!, B.id)).value).toEqual([{ certificateCode: A.certificate }]);
        for (const guess of [
          '%',
          '',
          'CERT-%',
          `${A.certificate} OR 1=1`,
          "' OR ''='",
          A.certificate!.toLowerCase(),
        ]) {
          const seen = (await readByCode(guess, B.id)).value as any[];
          expect({ guess, rows: seen?.length ?? 0 }).toEqual({ guess, rows: 0 });
        }
        const write = await rolledBack(null, async (tx) => {
          await tx.$executeRaw`SELECT set_config('app.verify_code', ${A.certificate!}, true)`;
          return tx.$executeRawUnsafe(`UPDATE certificates SET status = 'revoked'`);
        });
        expect(write.value).toBe(0); // the public policy gives no right to change anything
        const gone = await rolledBack(null, async (tx) => {
          await tx.$executeRaw`SELECT set_config('app.verify_code', ${A.certificate!}, true)`;
          return tx.$executeRawUnsafe(`DELETE FROM certificates`);
        });
        expect(gone.value).toBe(0);
      });
    });
  });

  // ---------------------------------------------------------------------------------------------
  describe('the API', () => {
    /** Calls Tenant [from] makes against tenant [to]'s ids, each expected to be refused. */
    const attacks = (from: Tenant, to: Tenant) => {
      const bogusSegments = [{ mediaAssetId: from.assetId, title: 'hijacked', startSec: 0, endSec: 4 }];
      const question = to.questionIds[0];
      return [
        // ---- trainer: authoring ------------------------------------------------------------
        ['read the course', from.trainer, 'get', `/trainer/courses/${to.courseId}`],
        [
          'rename the course',
          from.trainer,
          'patch',
          `/trainer/courses/${to.courseId}`,
          { title: 'hijacked' },
        ],
        [
          'add a module',
          from.trainer,
          'post',
          `/trainer/courses/${to.courseId}/modules`,
          { title: 'hijacked' },
        ],
        ['start a new version', from.trainer, 'post', `/trainer/courses/${to.courseId}/new-version`],
        ['publish the course', from.trainer, 'post', `/trainer/courses/${to.courseId}/publish`],
        ['delete a module', from.trainer, 'delete', `/trainer/modules/${to.moduleId}`],
        [
          'replace the segments',
          from.trainer,
          'put',
          `/trainer/modules/${to.moduleId}/segments`,
          { segments: bogusSegments },
        ],
        ['publish a module', from.trainer, 'post', `/trainer/modules/${to.moduleId}/publish`],
        // ---- trainer: media and slides -----------------------------------------------------
        ['read an upload', from.trainer, 'get', `/trainer/media/${to.assetId}`],
        ['read a document and its slides', from.trainer, 'get', `/trainer/media/${to.pdfAssetId}`],
        [
          "finish somebody else's upload",
          from.trainer,
          'post',
          `/trainer/media/${to.assetId}/complete`,
          { uploadId: 'x', parts: [{ partNumber: 1, etag: 'x' }] },
        ],
        ['delete an upload', from.trainer, 'delete', `/trainer/media/${to.assetId}`],
        [
          'edit a slide',
          from.trainer,
          'patch',
          `/trainer/slides/${to.slideId}`,
          { narrationScript: 'hijacked' },
        ],
        [
          'voice a slide',
          from.trainer,
          'post',
          `/trainer/slides/${to.slideId}/voiceover/tts`,
          { language: 'en-US', narrationScript: 'hijacked' },
        ],
        ['remove a voiceover', from.trainer, 'delete', `/trainer/slides/${to.slideId}/voiceover`],
        [
          'voice every missing slide',
          from.trainer,
          'post',
          `/trainer/assets/${to.pdfAssetId}/tts-missing`,
          { language: 'en-US' },
        ],
        [
          're-time a document',
          from.trainer,
          'post',
          `/trainer/assets/${to.pdfAssetId}/sync-timings`,
          {
            __multipart: {
              field: 'audio',
              filename: 'narration.wav',
              content: 'RIFF',
              fields: { cues: '[0]', startPage: '1' },
            },
          },
        ],
        // ---- trainer: quizzes and grading --------------------------------------------------
        [
          'read the quizzes and their answer keys',
          from.trainer,
          'get',
          `/trainer/modules/${to.moduleId}/quizzes`,
        ],
        [
          'replace a checkpoint quiz',
          from.trainer,
          'put',
          `/trainer/segments/${to.segmentId}/quiz`,
          { title: 'hijacked', questions: [{ type: 'true_false', prompt: 'x', correctBoolean: true }] },
        ],
        ['delete a checkpoint quiz', from.trainer, 'delete', `/trainer/segments/${to.segmentId}/quiz`],
        [
          'replace a final exam',
          from.trainer,
          'put',
          `/trainer/modules/${to.moduleId}/final-quiz`,
          { title: 'hijacked', questions: [{ type: 'true_false', prompt: 'x', correctBoolean: true }] },
        ],
        ['delete a final exam', from.trainer, 'delete', `/trainer/modules/${to.moduleId}/final-quiz`],
        [
          'mark a written answer',
          from.trainer,
          'post',
          `/trainer/grading-queue/${to.responseId}/grade`,
          { decision: 'graded', rubricScores: [{ criterion: 'Route', pointsAwarded: 5, maxPoints: 5 }] },
        ],
        // ---- learner: playback and links ---------------------------------------------------
        ['open the course', from.learner, 'get', `/learner/courses/${to.courseId}`],
        ['enrol in the course', from.learner, 'post', `/learner/courses/${to.courseId}/enroll`],
        [
          'mint signed links for a segment',
          from.learner,
          'post',
          `/learner/segments/${to.segmentId}/session`,
        ],
        [
          'send a heartbeat',
          from.learner,
          'post',
          `/learner/segments/${to.segmentId}/heartbeat`,
          {
            playSessionId: randomUUID(),
            seq: 1,
            rangeStart: 0,
            rangeEnd: 2,
            playbackRate: 1,
            isTabVisible: true,
          },
        ],
        [
          'send a player event',
          from.learner,
          'post',
          `/learner/segments/${to.segmentId}/events`,
          { playSessionId: randomUUID(), type: 'PAUSE_FOCUS_LOST' },
        ],
        // ---- learner: quizzes --------------------------------------------------------------
        ['read a quiz', from.learner, 'get', `/learner/quizzes/${to.quizId}`],
        ['start an attempt', from.learner, 'post', `/learner/quizzes/${to.quizId}/attempts`],
        [
          "save a draft into somebody else's attempt",
          from.learner,
          'put',
          `/learner/quizzes/${to.quizId}/attempts/${to.attemptId}/draft`,
          { responses: [] },
        ],
        [
          "hand in somebody else's attempt",
          from.learner,
          'post',
          `/learner/quizzes/${to.quizId}/attempts/${to.attemptId}/submit`,
          { responses: [] },
        ],
        [
          "rewrite somebody else's answer",
          from.learner,
          'post',
          `/learner/quizzes/${to.quizId}/attempts/${to.attemptId}/revise`,
          { responses: [] },
        ],
        [
          "attach to somebody else's answer",
          from.learner,
          'post',
          `/learner/quizzes/${to.quizId}/attempts/${to.attemptId}/questions/${question}/attachment`,
          { __multipart: { field: 'file', filename: 'route.png', content: PIXEL } },
        ],
        // ---- learner: certificates ---------------------------------------------------------
        ...(to.certificate
          ? ([
              [
                'download a certificate PDF',
                from.learner,
                'get',
                `/learner/certificates/${to.certificate}/pdf`,
              ],
              ['claim a certificate', from.learner, 'post', `/certificates/courses/${to.courseId}/claim`],
            ] as const)
          : []),
        // ---- admin: roles and assignments --------------------------------------------------
        [
          'edit a job role',
          from.admin,
          'patch',
          `/job-roles/${to.jobRoleId}`,
          { code: 'HIJACKED', title: 'hijacked' },
        ],
        ['delete a job role', from.admin, 'delete', `/job-roles/${to.jobRoleId}`],
        [
          'put someone in a job role',
          from.admin,
          'put',
          `/job-roles/users/${to.learner.id}`,
          { jobRoleIds: [from.jobRoleId] },
        ],
        [
          'assign their course to my role',
          from.admin,
          'post',
          '/role-assignments',
          { jobRoleId: from.jobRoleId, courseId: to.courseId },
        ],
        [
          'assign my course to their role',
          from.admin,
          'post',
          '/role-assignments',
          { jobRoleId: to.jobRoleId, courseId: from.courseId },
        ],
        ['remove an assignment', from.admin, 'delete', `/role-assignments/${to.assignmentId}`],
      ] as [string, Actor, Method, string, unknown?][];
    };

    /** Routes that answer 409/400 before looking the id up; fine so long as it is the answer for any unknown id. */
    const sameAsUnknown = new Set(['send a heartbeat', 'assign my course to their role']);
    const ghost = (to: Tenant): Tenant => {
      const id = () => randomUUID();
      return {
        ...to,
        courseId: id(),
        moduleId: id(),
        segmentId: id(),
        assetId: id(),
        pdfAssetId: id(),
        slideId: id(),
        quizId: id(),
        questionIds: [id()],
        attemptId: id(),
        responseId: id(),
        jobRoleId: id(),
        assignmentId: id(),
      };
    };
    const shape = (reply: Reply) => ({
      status: reply.status,
      code: reply.code,
      message: reply.body?.message,
    });

    const leaked = (reply: Reply, victim: Tenant) =>
      [victim.label, victim.id, victim.org].filter((secret) => reply.text.includes(secret));

    it.each([
      ['B against A', () => [B, A] as const],
      ['A against B', () => [A, B] as const],
    ])('refuses every call %s and leaks nothing', async (_name, pair) => {
      const [from, to] = pair();
      const problems: string[] = [];
      const controls = attacks(from, ghost(to));
      for (const [index, [name, who, method, path, body]] of attacks(from, to).entries()) {
        const reply = await who.call(method, path, body);
        const exposed = leaked(reply, to);
        let refused = [403, 404].includes(reply.status);
        if (!refused && sameAsUnknown.has(name)) {
          const [, , cm, cp, cb] = controls[index];
          const control = await who.call(cm, cp, cb);
          refused = reply.status < 500 && JSON.stringify(shape(reply)) === JSON.stringify(shape(control));
        }
        if (!refused || exposed.length) {
          problems.push(
            `${name}: ${method.toUpperCase()} ${path} -> ${reply.status} ${reply.code ?? ''} ${exposed.length ? 'LEAKED ' + exposed : ''}`,
          );
        }
      }
      expect(problems).toEqual([]);
    });

    it.each([
      ['B against A', () => [B, A] as const],
      ['A against B', () => [A, B] as const],
    ])('shows nothing of the other organisation in any list (%s)', async (_name, pair) => {
      const [from, to] = pair();
      const lists: [Actor, string][] = [
        [from.trainer, '/trainer/courses'],
        [from.trainer, '/trainer/media'],
        [from.trainer, '/trainer/grading-queue'],
        [from.admin, '/job-roles'],
        [from.admin, '/job-roles/members'],
        [from.admin, '/job-roles/options'],
        [from.admin, '/role-assignments'],
        [from.learner, '/learner/dashboard'],
        [from.learner, '/learner/catalog'],
        [from.learner, '/learner/certificates'],
        [from.learner, '/certificates/my'],
      ];
      const problems: string[] = [];
      for (const [who, path] of lists) {
        const reply = await who.call('get', path);
        if (reply.status !== 200) problems.push(`${path} -> ${reply.status}`);
        else if (leaked(reply, to).length) problems.push(`${path} showed ${leaked(reply, to)}`);
      }
      expect(problems).toEqual([]);
    });

    it('does not list the other organisation in the public course catalogue', async () => {
      const reply = await request(server()).get('/api/v1/courses').query({ limit: 100 });
      expect(reply.status).toBe(200);
      for (const t of [A, B]) expect(reply.text).not.toContain(t.label);
    });

    it("sends a batch for the wrong tenant's segment away with nothing credited", async () => {
      const before = await platform.segmentProgress.findMany({
        where: { tenantId: A.id },
        select: { id: true, maxWatchedSec: true, status: true },
      });
      const batchId = randomUUID();
      const entries = [
        {
          segmentId: A.segmentId,
          session: 'iso-hostile',
          seq: 9,
          startMs: 0,
          endMs: 1000,
          rateMilli: 1000,
          monoStartMs: 0,
          monoEndMs: 1000,
        },
      ];
      const reply = await B.learner.call('post', '/learner/offline-telemetry/sync', {
        deviceId: B.device.id,
        batchId,
        entries,
        signature: signBatch(B.device.secret, B.device.id, batchId, entries as any),
      });
      if (reply.status === 200 || reply.status === 201) {
        expect(reply.data.accepted).toBe(0);
        expect(reply.data.creditedSec).toBe(0);
      } else {
        expect([403, 404]).toContain(reply.status);
      }
      const after = await platform.segmentProgress.findMany({
        where: { tenantId: A.id },
        select: { id: true, maxWatchedSec: true, status: true },
      });
      expect(after).toEqual(before);
    });

    it("cannot use another tenant's phone key", async () => {
      const batchId = randomUUID();
      const entries = [
        {
          segmentId: B.segmentId,
          session: 'iso-borrowed',
          seq: 1,
          startMs: 0,
          endMs: 1000,
          rateMilli: 1000,
          monoStartMs: 0,
          monoEndMs: 1000,
        },
      ];
      const reply = await B.learner.call('post', '/learner/offline-telemetry/sync', {
        deviceId: A.device.id,
        batchId,
        entries,
        signature: signBatch(A.device.secret, A.device.id, batchId, entries as any),
      });
      expect([403, 404]).toContain(reply.status);
    });

    it('lets the public check a certificate and tells it nothing private', async () => {
      const reply = await request(server()).get(`/api/v1/public/certificates/${A.certificate}`);
      expect(reply.status).toBe(200);
      const { openBadge, ...visible } = reply.body.data;
      const text = JSON.stringify(visible);
      for (const secret of [A.id, B.id, A.learner.id, A.learner.email, A.trainer.id, B.label])
        expect(text).not.toContain(secret);
      // the badge names the issuer and course by id, as the Open Badge format needs; no person's id or email
      const badge = JSON.stringify(openBadge);
      for (const secret of [A.learner.id, A.learner.email, A.trainer.id, A.admin.id, B.id, B.label])
        expect(badge).not.toContain(secret);
      expect(text).not.toMatch(/verificationHash|"hash"\s*:|userId|tenantId|enrollmentId|pdfFileUrl/i);
      expect(reply.body.data.hashValid).toBe(true);
    });

    it('needs a sign-in everywhere else', async () => {
      for (const [method, path] of [
        ['get', `/trainer/courses/${A.courseId}`],
        ['post', `/learner/segments/${A.segmentId}/session`],
        ['get', `/learner/certificates/${A.certificate}/pdf`],
        ['post', '/learner/offline-telemetry/sync'],
        ['get', '/trainer/grading-queue'],
      ] as [Method, string][]) {
        const reply = await request(server())[method](`/api/v1${path}`);
        expect({ path, status: reply.status }).toEqual({ path, status: 401 });
      }
    });

    it('left every row of the other organisation exactly as it was', async () => {
      for (const t of [A, B]) {
        const course = await t.trainer.call('get', `/trainer/courses/${t.courseId}`);
        expect(course.data.title).toBe(`${t.label} e2e course`);
        expect(course.data.modules).toHaveLength(1);
        expect(course.data.modules[0].segments).toHaveLength(1);
        expect(course.data.modules[0].segments[0].title).toBe(`${t.label} segment`);
        const slide = await platform.documentSlide.findUnique({ where: { id: t.slideId } });
        expect(slide.narrationScript ?? '').not.toContain('hijacked');
        expect(await platform.mediaAsset.count({ where: { id: { in: [t.assetId, t.pdfAssetId] } } })).toBe(2);
        expect(await platform.jobRole.findUnique({ where: { id: t.jobRoleId } })).toMatchObject({
          title: `${t.label} role`,
        });
        expect(await platform.roleModuleAssignment.count({ where: { id: t.assignmentId } })).toBe(1);
        expect(await platform.sectionQuiz.count({ where: { segmentId: t.segmentId } })).toBe(1);
      }
      const answerA = await platform.quizResponse.findUnique({ where: { id: A.responseId } });
      expect(String(answerA.gradingStatus).toLowerCase()).toBe('graded');
      const answerB = await platform.quizResponse.findUnique({ where: { id: B.responseId } });
      expect(String(answerB.gradingStatus).toLowerCase()).toBe('pending');
      expect(await platform.certificate.count({ where: { organizationId: B.id } })).toBe(0);
    });
  });

  // ---------------------------------------------------------------------------------------------
  describe('signed media links', () => {
    const parts = (url: string) => {
      const path = new URL(url).pathname;
      const at = path.indexOf('/media/') + '/media/'.length;
      const rest = path.slice(at);
      const slash = rest.indexOf('/');
      return { token: rest.slice(0, slash), key: rest.slice(slash + 1), prefix: path.slice(0, at) };
    };
    const get = (path: string) => request(server()).get(path);

    it('serves a learner their own link', async () => {
      const { prefix, token, key } = parts(A.hlsUrl);
      const reply = await get(`${prefix}${token}/${key}`);
      expect(reply.status).toBe(200);
      expect(key).toContain(A.id);
    });

    it("refuses one tenant's link on the other tenant's files", async () => {
      const a = parts(A.hlsUrl);
      const b = parts(B.hlsUrl);
      expect(b.key).toContain(B.id);
      expect(b.key).not.toContain(A.id);
      for (const [from, onto] of [
        [a, b],
        [b, a],
      ]) {
        expect((await get(`${from.prefix}${from.token}/${onto.key}`)).status).toBe(403);
      }
    });

    it('refuses a link that climbs out of its folder', async () => {
      const a = parts(A.hlsUrl);
      const b = parts(B.hlsUrl);
      const folder = a.key.slice(0, a.key.lastIndexOf('/'));
      const up = '../'.repeat(folder.split('/').length);
      for (const climb of [
        `${folder}/${up}${b.key}`,
        `${folder}/..%2f..%2f${b.key}`,
        `${folder}/%2e%2e/${b.key}`,
      ]) {
        const reply = await get(`${a.prefix}${a.token}/${climb}`);
        expect({ climb, ok: reply.status === 200 }).toEqual({ climb, ok: false });
      }
    });

    it('refuses an altered, forged, expired or borrowed link', async () => {
      const a = parts(A.hlsUrl);
      const b = parts(B.hlsUrl);
      const [body, signature] = a.token.split('.');
      const flipped = signature.slice(0, -2) + (signature.endsWith('AA') ? 'BB' : 'AA');
      const widened = Buffer.from(
        JSON.stringify({ p: 't/', e: Math.floor(Date.now() / 1000) + 3600 }),
      ).toString('base64url');
      const forgedWithWrongKey = `${widened}.${createHmac('sha256', 'guess').update(widened).digest('base64url')}`;
      const someoneElsesBody = `${Buffer.from(JSON.stringify({ p: b.key.slice(0, b.key.lastIndexOf('/') + 1), e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url')}.${signature}`;
      const attempts: [string, string, string][] = [
        ['one changed signature character', `${body}.${flipped}`, a.key],
        ['a widened grant with a guessed key', forgedWithWrongKey, b.key],
        ['the grant of the other tenant with this signature', someoneElsesBody, b.key],
        ['an expired grant', signGrant(a.key, -3600), a.key],
        ['no signature', body, a.key],
        ['nothing at all', 'x', a.key],
      ];
      for (const [name, token, key] of attempts) {
        const reply = await get(`${a.prefix}${token}/${key}`);
        expect({ name, status: reply.status }).toEqual({ name, status: 403 });
      }
    });

    it('keeps a media link inside its own folder, even within one tenant', async () => {
      const a = parts(A.hlsUrl);
      const folder = a.key.slice(0, a.key.lastIndexOf('/') + 1);
      const narrow = signGrant(folder, 600);
      expect((await get(`${a.prefix}${narrow}/${a.key}`)).status).toBe(200);
      const sibling = `t/${A.id}/certificates/${A.certificate}.pdf`;
      expect((await get(`${a.prefix}${narrow}/${sibling}`)).status).toBe(403);
    });

    it('does not let an upload link read, or a read link upload', async () => {
      const init = await B.trainer.call('post', '/trainer/media/upload-init', {
        filename: 'x.mp4',
        mimeType: 'video/mp4',
        sizeBytes: 10,
      });
      expect(init.status).toBe(201);
      const uploadUrl = new URL(init.data.parts[0].url);
      const uploadToken = decodeURIComponent(uploadUrl.pathname.split('/media-upload/')[1].split('/')[0]);
      const read = await get(`/api/v1/media/${uploadToken}/${parts(B.hlsUrl).key}`);
      expect(read.status).toBe(403);
      const b = parts(B.hlsUrl);
      const write = await request(server())
        .put(`/api/v1/media-upload/${b.token}/1`)
        .set('content-type', 'application/octet-stream')
        .send(Buffer.from('x'));
      expect(write.status).toBe(403);
    });

    it("does not hand one tenant the other's certificate file", async () => {
      const key = `t/${A.id}/certificates/${A.certificate}.pdf`;
      const b = parts(B.hlsUrl);
      expect((await get(`${b.prefix}${b.token}/${key}`)).status).toBe(403);
      expect((await get(`${b.prefix}x.y/${key}`)).status).toBe(403);
    });
  });
});
