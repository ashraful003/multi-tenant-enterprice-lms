// 500-concurrent-heartbeat load test (Proposal §9, Sprint 6).
//
// Builds one organisation with one course and N learners, then has every learner watch two 12 s
// segments in real time, over persistent connections like a browser or phone app keeps:
//
//   burst   every learner sends the same round at the same instant (the worst case for the
//           single-session lock, the row locks on segment_progress and the database pool), then
//           the last heartbeat is re-sent twice per learner, concurrently (replay / double-submit)
//   steady  the same learners at their own pace: each on its own clock, started at a random moment
//
// It checks what the proposal's invariants require under that load, not only that the server
// stays up: every honest stretch is credited once, every segment ends completed, nothing is
// counted twice, and no honest learner is flagged.
//
//   needs:  the API running (ideally a production build: NODE_ENV=production node dist/src/main;
//           development mode logs every SQL query), PostgreSQL, ffmpeg (for the one upload)
//   run:    LMS_API=http://localhost:4000/api/v1 node scripts/load-heartbeats.mjs
//   knobs:  LOAD_LEARNERS (500), LOAD_ROUND_SEC (6), LOAD_BURST_P99_MS (6000), LOAD_STEADY_P99_MS (1500),
//           LOAD_CERT_WAIT_SEC (300), LOAD_KEEP=1 (keep the data)
import 'dotenv/config';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import http from 'node:http';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';

const here = dirname(fileURLToPath(import.meta.url));
const API = process.env.LMS_API || 'http://localhost:4000/api/v1';
const LEARNERS = Number(process.env.LOAD_LEARNERS || 500);
const ROUND_SEC = Number(process.env.LOAD_ROUND_SEC || 6);
const SEGMENT_SEC = 12;
const ROUNDS = SEGMENT_SEC / ROUND_SEC;
const BURST_P99_MS = Number(process.env.LOAD_BURST_P99_MS || 6000);
const STEADY_P99_MS = Number(process.env.LOAD_STEADY_P99_MS || 1500);
const CERT_WAIT_MS = Number(process.env.LOAD_CERT_WAIT_SEC || 300) * 1000;
const key = process.env.LEARNING_SERVICE_KEY;
const fixture = resolve(here, '../../web/e2e/fixtures/clip-24s.mp4');
const stamp = Date.now().toString(36);
const org = `Test Org Load ${stamp}`;
const platform = new PrismaClient({ datasources: { db: { url: process.env.PLATFORM_DATABASE_URL } } });

if (!key || key.length < 32) throw new Error('LEARNING_SERVICE_KEY is not set in backend/.env');
if (!Number.isInteger(ROUNDS)) throw new Error('LOAD_ROUND_SEC must divide 12');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const failures = [];
const check = (name, ok, detail = '') => {
  if (!ok) failures.push(name);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  -> ' + (typeof detail === 'string' ? detail : JSON.stringify(detail))}`);
};

/** Runs [work] over [items] with at most [width] in flight. */
async function pool(items, width, work) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(width, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await work(items[i], i);
      }
    }),
  );
  return out;
}

// Connections are kept between rounds, as a browser or the phone app keeps them.
const agent = new http.Agent({ keepAlive: true, keepAliveMsecs: 30_000, maxSockets: Infinity, maxFreeSockets: 4000 });
let connectRetries = 0;

function once(method, path, headers, payload) {
  return new Promise((resolveReply) => {
    const url = new URL(API + path);
    const req = http.request(
      {
        agent,
        method,
        hostname: url.hostname,
        port: url.port,
        path: url.pathname + url.search,
        headers: { ...headers, ...(payload ? { 'content-type': 'application/json', 'content-length': Buffer.byteLength(payload) } : {}) },
        timeout: 30_000,
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          let json = {};
          try {
            json = JSON.parse(Buffer.concat(chunks).toString('utf8'));
          } catch {
            // an error page: reported by status
          }
          resolveReply({ status: res.statusCode, json });
        });
      },
    );
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', (error) => resolveReply({ status: 0, error: error.code || error.message }));
    if (payload) req.write(payload);
    req.end();
  });
}

/** A connection that could not be made (the operating system's accept queue was full) is tried again. */
const call = async (who, method, path, body) => {
  const started = performance.now();
  const headers = who ? { authorization: `Bearer ${who.token}` } : { 'x-service-key': key };
  const payload = body ? JSON.stringify(body) : undefined;
  let reply;
  for (let attempt = 0; attempt < 4; attempt++) {
    reply = await once(method, path, headers, payload);
    if (reply.status !== 0 || !['ECONNREFUSED', 'ECONNRESET', 'EADDRNOTAVAIL'].includes(reply.error)) break;
    connectRetries++;
    await sleep(25 * 2 ** attempt + Math.random() * 25);
  }
  return {
    status: reply.status,
    ms: performance.now() - started,
    error: reply.error,
    data: reply.json?.data,
    code: reply.json?.error?.code,
    message: reply.json?.message,
  };
};

async function identity(label, role, name) {
  const res = await call(null, 'POST', '/internal/auth/token', { email: `antiskip-test-load-${stamp}-${label}@example.com`, fullName: name, role, tenant: org });
  if (res.status !== 200) throw new Error(`token ${res.status}: ${res.message ?? res.error}`);
  return { token: res.data.accessToken, userId: res.data.userId };
}

const percentile = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)] ?? 0;
const summary = (samples) => {
  const ms = samples.map((s) => s.ms).sort((a, b) => a - b);
  const codes = {};
  for (const s of samples) {
    const name = s.status === 0 ? `0 ${s.error}` : s.status >= 500 ? `${s.status} ${String(s.message).slice(0, 40)}` : s.status;
    codes[name] = (codes[name] || 0) + 1;
  }
  return { n: samples.length, p50: Math.round(percentile(ms, 50)), p95: Math.round(percentile(ms, 95)), p99: Math.round(percentile(ms, 99)), max: Math.round(ms[ms.length - 1] ?? 0), codes };
};
const line = (label, s) => console.log(`      ${label.padEnd(30)} n=${s.n}  p50=${s.p50} ms  p95=${s.p95} ms  p99=${s.p99} ms  max=${s.max} ms  status=${JSON.stringify(s.codes)}`);
const beat = (who, segmentId, from, to) =>
  call(who, 'POST', `/learner/segments/${segmentId}/heartbeat`, {
    playSessionId: who.playSessionId,
    seq: ++who.seq,
    rangeStart: from,
    rangeEnd: to,
    playbackRate: 1,
    isTabVisible: true,
  });
const open = async (who, segmentId) => {
  const session = await call(who, 'POST', `/learner/segments/${segmentId}/session`);
  if (session.status >= 300) throw new Error(`session ${session.status} ${session.message ?? session.error}`);
  who.playSessionId = session.data.playSessionId;
  who.opened = performance.now();
  who.seq = 0;
};

let exitCode = 1;
try {
  console.log(`API ${API}  learners ${LEARNERS}  ${ROUNDS} rounds of ${ROUND_SEC} s per segment`);

  // ---- setup: one trainer, one published course with two segments, N enrolled learners ----------------
  const trainer = await identity('trainer', 'trainer', 'Load Trainer');
  const course = (await call(trainer, 'POST', '/trainer/courses', { title: `Load e2e ${stamp}` })).data;
  const section = (await call(trainer, 'POST', `/trainer/courses/${course.id}/modules`, { title: 'Load' })).data;
  const bytes = readFileSync(fixture);
  const init = await call(trainer, 'POST', '/trainer/media/upload-init', { filename: 'clip-24s.mp4', mimeType: 'video/mp4', sizeBytes: bytes.length });
  if (init.status !== 201) throw new Error(`upload-init ${init.status} ${init.message}`);
  const put = await fetch(init.data.parts[0].url, { method: 'PUT', headers: { 'content-type': 'application/octet-stream' }, body: bytes });
  await call(trainer, 'POST', `/trainer/media/${init.data.assetId}/complete`, { uploadId: init.data.uploadId, parts: [{ partNumber: 1, etag: put.headers.get('etag') }] });
  for (let i = 0; ; i++) {
    const asset = (await call(trainer, 'GET', `/trainer/media/${init.data.assetId}`)).data;
    if (asset?.status === 'READY') break;
    if (asset?.status === 'FAILED' || i > 180) throw new Error('video processing failed or timed out');
    await sleep(1000);
  }
  const saved = await call(trainer, 'PUT', `/trainer/modules/${section.id}/segments`, {
    segments: [
      { mediaAssetId: init.data.assetId, title: 'Burst', startSec: 0, endSec: SEGMENT_SEC },
      { mediaAssetId: init.data.assetId, title: 'Steady', startSec: SEGMENT_SEC, endSec: 2 * SEGMENT_SEC },
    ],
  });
  if (saved.status !== 200) throw new Error(`segments ${saved.status} ${saved.message}`);
  const [burstSegment, steadySegment] = (await call(trainer, 'GET', `/trainer/courses/${course.id}`)).data.modules[0].segments.map((s) => s.id);
  const published = await call(trainer, 'POST', `/trainer/courses/${course.id}/publish`);
  if (published.status >= 300) throw new Error(`publish ${published.status} ${published.message}`);

  const setupStart = performance.now();
  const learners = await pool(Array.from({ length: LEARNERS }, (_, i) => i), 25, async (i) => {
    const who = await identity(`l${i}`, 'learner', `Load Learner ${i}`);
    const enrolled = await call(who, 'POST', `/learner/courses/${course.id}/enroll`);
    if (enrolled.status >= 300) throw new Error(`enroll ${enrolled.status} ${enrolled.message}`);
    return who;
  });
  await pool(learners, 25, (who) => open(who, burstSegment));
  console.log(`      set up ${LEARNERS} learners in ${Math.round((performance.now() - setupStart) / 1000)} s`);

  // ---- burst: every learner sends the same round at the same instant ---------------------------------
  const clockStart = Math.max(...learners.map((l) => l.opened));
  const burst = [];
  for (let round = 1; round <= ROUNDS; round++) {
    const due = clockStart + round * ROUND_SEC * 1000 + 250; // real time has passed: nobody is early
    await sleep(Math.max(0, due - performance.now()));
    const results = await Promise.all(learners.map((who) => beat(who, burstSegment, (round - 1) * ROUND_SEC, round * ROUND_SEC)));
    burst.push(...results);
    line(`burst round ${round} (${LEARNERS} at once)`, summary(results));
  }
  // the last heartbeat again, twice per learner, all at once: a replay and a double-submit
  const storm = await Promise.all(
    learners.flatMap((who) =>
      [0, 1].map(() =>
        call(who, 'POST', `/learner/segments/${burstSegment}/heartbeat`, {
          playSessionId: who.playSessionId,
          seq: who.seq,
          rangeStart: (ROUNDS - 1) * ROUND_SEC,
          rangeEnd: SEGMENT_SEC,
          playbackRate: 1,
          isTabVisible: true,
        }),
      ),
    ),
  );
  line(`replay storm (${storm.length})`, summary(storm));

  // ---- steady: each learner on its own clock, started at a random moment ------------------------------
  const steady = (
    await Promise.all(
      learners.map(async (who) => {
        await sleep(Math.random() * ROUND_SEC * 1000);
        await open(who, steadySegment);
        const mine = [];
        for (let round = 1; round <= ROUNDS; round++) {
          await sleep(Math.max(0, who.opened + round * ROUND_SEC * 1000 + 250 - performance.now()));
          mine.push(await beat(who, steadySegment, (round - 1) * ROUND_SEC, round * ROUND_SEC));
        }
        return mine;
      }),
    )
  ).flat();
  line(`steady (${LEARNERS} jittered)`, summary(steady));

  // ---- what the proposal requires, under that load ---------------------------------------------------
  const honest = [...burst, ...steady];
  const refused = honest.filter((r) => r.status !== 200 || r.data?.reason);
  check(`every one of the ${honest.length} honest heartbeats was answered 200`, honest.every((r) => r.status === 200), summary(honest.filter((r) => r.status !== 200)));
  check('no honest heartbeat was flagged (no reason returned)', refused.length === 0, refused.slice(0, 3));
  // 1000 brand-new connections at one instant can overflow the operating system's accept queue (Windows keeps it
  // short): those never reach the application, so they are counted apart from what the server answered
  const unreachable = storm.filter((r) => r.status === 0 && r.error === 'ECONNREFUSED');
  const answered = storm.filter((r) => !unreachable.includes(r));
  console.log(`      replay storm: ${answered.length} answered, ${unreachable.length} could not even open a connection`);
  check('every request the server received in the replay storm got a 200 (no 5xx, timeout or throttle)', answered.length > 0 && answered.every((r) => r.status === 200), summary(answered.filter((r) => r.status !== 200)));
  check(`burst p99 is under ${BURST_P99_MS} ms (all ${LEARNERS} at the same instant)`, summary(burst).p99 <= BURST_P99_MS, summary(burst));
  check(`steady p99 is under ${STEADY_P99_MS} ms (jittered, ${ROUND_SEC} s cadence)`, summary(steady).p99 <= STEADY_P99_MS, summary(steady));
  console.log(`      connections retried after a refused connect: ${connectRetries}`);

  for (const [name, segmentId] of [
    ['burst', burstSegment],
    ['steady', steadySegment],
  ]) {
    const rows = await platform.segmentProgress.findMany({ where: { segmentId }, select: { status: true, maxWatchedSec: true, integrityViolationsCount: true, watchedRanges: true } });
    const done = (r) => String(r.status).toLowerCase() === 'completed';
    check(`${name}: all ${LEARNERS} learners have a progress row`, rows.length === LEARNERS, rows.length);
    check(`${name}: every segment ended completed`, rows.every(done), rows.filter((r) => !done(r)).slice(0, 3));
    check(`${name}: every learner is credited exactly ${SEGMENT_SEC} s, never more`, rows.every((r) => Math.abs(r.maxWatchedSec - SEGMENT_SEC) < 0.51), rows.filter((r) => Math.abs(r.maxWatchedSec - SEGMENT_SEC) >= 0.51).slice(0, 3).map((r) => r.maxWatchedSec));
    check(`${name}: no honest learner collected an integrity violation`, rows.every((r) => r.integrityViolationsCount === 0), rows.filter((r) => r.integrityViolationsCount).length);
    check(`${name}: the watched ranges merged into one stretch each`, rows.every((r) => Array.isArray(r.watchedRanges) && r.watchedRanges.length === 1), rows.filter((r) => !Array.isArray(r.watchedRanges) || r.watchedRanges.length !== 1).slice(0, 2).map((r) => r.watchedRanges));
  }
  const sessions = await platform.playbackSession.count({ where: { segmentId: steadySegment } });
  check('one play session per learner', sessions === LEARNERS, sessions);

  // every learner has now finished the course, so every learner is owed a certificate (PDF and QR code)
  const orgId = (await platform.organization.findFirst({ where: { name: org }, select: { id: true } })).id;
  const waitStart = performance.now();
  let issued = 0;
  while (performance.now() - waitStart < CERT_WAIT_MS) {
    issued = await platform.certificate.count({ where: { organizationId: orgId } });
    if (issued >= LEARNERS) break;
    await sleep(2000);
  }
  console.log(`      ${issued} certificates issued ${Math.round((performance.now() - waitStart) / 1000)} s after the last heartbeat`);
  check(`all ${LEARNERS} certificates were issued, once each, within ${CERT_WAIT_MS / 1000} s`, issued === LEARNERS, issued);

  exitCode = failures.length ? 1 : 0;
  console.log(failures.length ? `${failures.length} FAILED` : 'all passed');
} catch (error) {
  console.error(error);
} finally {
  agent.destroy();
  if (!process.env.LOAD_KEEP) {
    try {
      execFileSync(process.execPath, ['scripts/cleanup-test-accounts.mjs'], { cwd: resolve(here, '..'), stdio: 'inherit' });
    } catch {
      // the names carry the "Test Org" / antiskip-test prefixes the cleanup script looks for
    }
  }
  await platform.$disconnect();
}
process.exit(exitCode);
