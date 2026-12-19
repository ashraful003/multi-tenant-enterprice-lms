# Developer Technical Proposal: implementation status

Source: `Proshikhon_Developer_Technical_Proposal.docx`. This file maps its sections to code.

## Running it

| What | Command (from the folder) |
|---|---|
| PostgreSQL, on this computer | the installed PostgreSQL 18 on port 5432, database `proshikhon` (a Windows service that starts by itself) |
| PostgreSQL, a new computer: a project-only server on port 5433 | `backend`: `npm run db:local -- init`, later `npm run db:local -- start` |
| Move from the project-only server to the installed one (once) | `backend`: `node scripts/move-to-server.mjs` (asks for that server's `postgres` password and does not keep it) |
| Apply migrations | `backend`: `npm run db:migrate` |
| Import the web app's data (once) | `backend`: `node scripts/import-web-data.mjs` |
| Website database on a project-only server: role and schema `web` (once) | `backend`: `npm run db:local -- web` (writes `WEB_DATABASE_URL` into `web/.env.local`) |
| Copy an old `web/data/proshikhon.db` into PostgreSQL (once) | `web`: `npm run db:import-sqlite` |
| API (port 4000) | `backend`: `npm run start:dev` |
| Web (port 3000) | `web`: `npm run dev` |

On other ports, set `PORT`, `APP_URL` and `CORS_ORIGINS` for the API and `BACKEND_API_URL` for the web app. The studio's
uploads go from the browser to the API at `APP_URL`, so the website's address has to be in `CORS_ORIGINS`.
Browser tests: `web`: `npx playwright test` (`E2E_BASE_URL` if the site is not on port 3000).

## Sprint 1: tenancy, roles, dashboard (§4.1, §9)

| Requirement | Where |
|---|---|
| PostgreSQL, forced row-level security, `tenant_id` on new tables | `backend/prisma/migrations`, `backend/src/database/tenant-db.ts` |
| Job roles apart from permission roles | `backend/src/modules/role-assignment` |
| Auto-enrolment on invite, CSV / HR-sync import, job-role change (async event) | `auto-enrollment.service.ts`, `job-roles.service.ts` |
| `role_auto` enrolments, due dates, mandatory flag, notification | same; `notifications/notifier.service.ts` |
| Learner dashboard, catalogue, self-enrolment | `backend/src/modules/learner`, web `/learn/training` |
| Admin screen for job roles, rules and imports | web `/job-roles` |
| Web app uses the API | `web/src/app/api/lms`, `web/src/lib/server/lms.ts`, `backend/src/modules/web-bridge` |

Not done: push and SMS notifications (no provider). E-mail is sent only when `SMTP_HOST` is set and
the queue server (Redis) is running.

## Sprint 2: uploads and document narration (§5.1, §5.2)

| Requirement | Where |
|---|---|
| Signed multipart upload, magic-byte and size checks | `backend/src/modules/authoring/media-upload.service.ts`, `media-files.ts` |
| Video: HLS up to the source height, 64 kbps AAC, thumbnail sprite, waveform peaks | `modules/media/video-processing.ts` |
| Documents: LibreOffice, Poppler to WebP, PyMuPDF text and script pre-fill | `modules/media/document-processing.ts`, `scripts/extract_text.py` |
| Narration: microphone, upload, sync timings, AI voice (Azure, Google, ElevenLabs, Windows) | `voiceover.service.ts`, `modules/media/tts` |
| Publish gate (422 with slide ids and page numbers), also on the older publish endpoint | `publish-gate.ts` |
| Video slices and page-group segments, per-segment controls | `segment.rules.ts`, `course-authoring.service.ts` |
| Immutable versions: editing a published course makes a draft; enrolled learners stay | `course-authoring.service.ts` |
| Trainer screens | web `/studio/training` |
| Voiceover gate proof | `web/e2e/voiceover-gate.spec.ts` |

Storage and queue on a developer machine: files go to `backend/storage/media` (MinIO no longer
publishes a Windows build), and without Redis media jobs run inside the API process.

Not verified: DOC, DOCX and PPTX conversion (LibreOffice is not installed on this machine), the S3
driver, the cloud voices, and `backend/Dockerfile.media` (no Docker here).

## Sprint 3: slicer and anti-skip player (§4.2, §4.3, §8)

| Requirement | Where |
|---|---|
| Server judges every report: interval merge, speed lock, high-water mark, tab focus, replay | `backend/src/modules/playback/integrity.rules.ts` |
| One player per learner (Redis lock, mirrored in PostgreSQL), violations audit log | `playback-lock.ts`, `playback.service.ts`, migration `0003_playback_sessions` |
| Sequential unlocking, module and enrolment roll-up, `enrollment.completed` event | `backend/src/modules/progression` |
| Web player: no native controls or PiP, blocked seek keys, pause on tab blur, idle check, 10 s reports kept in IndexedDB while offline | web `/learn/training/[courseId]`, `web/src/components/lms/player` |
| Narrated slides: "Next" locked until the page is heard and its transcript read to the end | `SlidePlayer.tsx`, `slide_segment.dart` |
| Mobile player: same rules, app lifecycle pause, no scrubber | `Mobile/lib/presentation/screens/training`, `services/playback_reporter.dart` |
| Anti-skip, tab-blur, one-player and slide-lock proofs | `web/e2e/player.spec.ts` |

Where this differs from the proposal, on purpose:

- The proposal allows each report to run 2.5 s over real time. Granted per report, that adds up to a skip,
  so the margin is lent once and has to be paid back by the following reports.
- Moving the high-water mark costs as much as watching the stretch, so it cannot creep forward in jumps.
- Unused time is banked for 120 s at most. So after a network drop at most that much is credited at once;
  both players pause before more than 100 s is waiting to be sent.

Mobile: the app keeps its own offline demo accounts. Company training is a separate screen (My Learning)
where the learner signs in with the website account. Run it with
`flutter run --dart-define=WEB_URL=http://<computer address>:3000` (the Android emulator default is already
`http://10.0.2.2:3000`). Video needs the API reachable on the same address.

Not verified: the mobile screens on a device or emulator (this machine has no emulator image). The app's
client and reporting logic were run against the live server (`Mobile/test/training_live_test.dart`).
Three older tests in `Mobile/test/organization_setup_test.dart` fail: they expect organisation ids the seed
data no longer has.

## Sprint 4: section quizzes and the grading queue (§5.3, §7.1, §8.4, §9)

| Requirement | Where |
|---|---|
| Seven question types, answer keys kept on the server (`options_json` is shown, `answer_key_json` and the rubric are not) | `backend/src/modules/quizzes/question.rules.ts` |
| Quiz on a segment (checkpoint) or a module (final exam, `segment_id NULL`); pass mark, attempts, cooldown, time limit, sampling, shuffling | `quiz-authoring.service.ts`, `quiz.dto.ts`; Training Studio `QuizEditor.tsx` |
| Server-timed attempts, +30 s grace, drafts saved every 15 s, late hand-in counts only saved answers | `quiz-attempt.service.ts`; web `QuizPlayer.tsx`; mobile `training_quiz_screen.dart` |
| Gate: segment watched (or rewatched), cooldown, attempts left, final exam needs every segment passed | `quiz.rules.ts` `attemptBlocker`, `quiz-attempt.service.ts` |
| `rewatch_segment_on_fail`: a failed try wipes the watched record and closes the quiz until the segment is watched again | `quiz-progress.ts`, `playback.service.ts` |
| Policy A (`block_until_graded`) and Policy B (`defer_to_certificate_gate`, default), segment states of the §4.3 diagram | `quiz.rules.ts` `judgeSubmission` and `segmentAfter` |
| Enrolment completes only when no written answer waits and every final is passed; the certificate claim now needs `COMPLETED` | `progression.ts`, `certificates.service.ts` |
| Trainer grading queue: oldest first, 48 h overdue badge, split view, rubric sliders, feedback, Pass and Request Revision, `quiz.graded` event | `grading.service.ts`; web `/studio/grading-queue` |
| Written answers: word minimum, image or PDF attachment checked by content (10 MB), rewrite after a revision request | `quiz-attempt.service.ts` |
| Endpoints `GET/POST learner/quizzes/:quizId[/attempts[/:id/submit]]`, `GET trainer/grading-queue`, `POST trainer/grading-queue/:responseId/grade` | `quiz.controllers.ts` |
| Policy A and B transitions, marking of all seven types, attempt limits | `quiz.rules.spec.ts` (Jest) |
| Whole flow against the API (35 checks, including another organisation being refused) | scratch script `e2e-sprint4.mjs` |
| "Written quiz certificate hold": the trainer builds the quiz in the Studio, the learner passes the marked part and carries on, completion is held, the trainer marks it in the queue and the course completes | `web/e2e/quiz.spec.ts` |

Where this differs from the proposal, on purpose:

- A written answer on a quiz that cannot pass any more (the marked part already fails, even with full marks on
  the essay) fails at once instead of waiting for a trainer to read it.
- Answers are never shown with a failed try while attempts remain; the explanation appears once the quiz is
  passed or the attempts are used up.
- The grading queue shows a trainer only the answers of their own courses (and unclaimed ones), never their own
  work, and a quiz in a published course cannot be edited in place (new version first).
- Progress shows 100 % while only a written answer is waiting. Completion, and so the certificate, waits for the
  trainer: the enrolment is `PENDING_GRADING`.

Fixed along the way: the compiler no longer reads the `.ts` video pieces under `backend/storage`, which would
have broken `npm run build` once anyone uploaded a video.

Mobile: all seven types, timer by the server clock, autosave, photo attachment, results and rewrite after a
revision request. PDF attachments and the trainer's grading queue are on the website only. The client was run
against the live server (`Mobile/test/training_live_test.dart`, with attachment upload); the screens were not
run on a device or emulator.

Not built yet: a way for a trainer to give a learner more attempts once they are used up (the proposal does not
describe one). The 48 h overdue alert is a badge in the queue and, from Sprint 5, a notice to the trainer.

## Sprint 5: certificates, recertification and offline sync (§5.4, §7.2, §8.5, §9)

| Requirement | Where |
|---|---|
| Certificate issued when the enrolment becomes `COMPLETED`, in the background, once per enrolment (`uq_certificate_enrollment`) | `certificates/certificate-issuer.service.ts` (`enrollment.completed` event, queue `certificate-issue`, job `cert-{enrollmentId}`) |
| Number `CERT-APEX-2026-004812`: organisation code, year, serial per organisation and year (advisory lock, so two certificates never share one) | `certificate.rules.ts` `certificateNumber`, `nextSerial`; the issuer |
| `verification_hash = SHA-256(number \|\| tenant \|\| user \|\| course \|\| issued_at \|\| final score \|\| secret)`, compared in constant time | `certificate.rules.ts` `verificationHash`, `hashMatches` |
| Open Badges 3.0 JSON-LD (`credentialSubject`, `achievement`, `issuanceDate`, `expirationDate`, `proof`) with a real `eddsa-jcs-2022` signature and a `did:key` issuer | `certificate.rules.ts` `openBadge`, `badgeIsIntact`; downloadable at `/verify/{number}/badge.json` |
| Branded PDF: logo, brand colours, learner name, department and job role, course, completion date, score, number, QR to the verify page | `certificate-pdf.ts`, `certificate-logo.ts`; stored under `t/{tenant}/certificates/` |
| Learner downloads the PDF; nobody else can | `GET learner/certificates/:number/pdf` (own certificates only, `Cache-Control: no-store`) |
| Public check without signing in: name, organisation, course, dates, "Hash valid" | `GET public/certificates/:number`; web `/verify/[certificateNumber]` |
| Daily job: reminders at 30, 14 and 7 days (each once); at expiry the certificate becomes `expired`, a new training round opens (cycle + 1, due in 30 days) and the learner sees `RECERT_REQUIRED` | `recertification.service.ts`, `scheduler/daily-jobs.service.ts`; web `MyTraining.tsx` |
| 48 h grading alert: one notice per trainer for answers waiting longer, never repeated for the same answer | `quizzes/grading-alerts.service.ts` (`sla_alerted_at`) |
| `POST learner/offline-telemetry/sync`: signed batches, monotonic timestamps, credit capped at 1x real time | `playback/offline-sync.service.ts`, `offline.rules.ts`, `offline.controller.ts` |
| Phone: stretches stored in an encrypted SQLite file (SQLCipher, key in Keychain/Keystore), stamped with the monotonic clock, signed with the key the server gave the phone, sent when signed in | `Mobile/lib/data/datasources/local/offline_watch_store.dart`, `presentation/services/offline_watch.dart` |
| Certificate numbers, hash, expiry and reminder rules, PDF, logos, offline rules | `certificate.rules.spec.ts` (19), `certificate-pdf.spec.ts` (8), `offline.rules.spec.ts` (18) |
| Phone recorder, signing against the text the server signs, retry and re-registration | `Mobile/test/offline_watch_test.dart` (20), and live against the API in `training_live_test.dart` |
| Whole flow against the API (58 checks: forged and edited batches, replay, too fast, 48 h alert, certificate, public check, tampering, reminders, expiry) | scratch script `e2e-sprint5.mjs` |
| "Written quiz certificate hold" ends with the certificate: PDF with a QR code, public page says valid, a made-up number finds nothing | `web/e2e/quiz.spec.ts` |

Where this differs from the proposal, on purpose:

- `POST learner/offline-telemetry/devices` is new. A batch is signed per phone, so the phone first has to be
  given a key; registering again gives a new one. The server keeps the key and checks every batch with it.
- `POST admin/daily-run` is new (organisation admins only; its `now` option is refused in production). It runs
  the daily job at once and lets the tests move the clock; without it the T-30/14/7 steps could not be tested.
- The daily job is a timer in the API (once a day after `DAILY_JOB_HOUR_UTC`), and every step claims its work in
  the database, so two API processes never send a reminder twice. It is not a BullMQ repeatable job.
- Certificates go through a BullMQ queue when Redis answers; Redis is not installed on this computer, so they
  run in-process instead (same code, same one-job-per-enrolment rule). Nothing here has been run against Redis.
- The QR code points to `WEB_APP_URL/verify/{number}` (the `/verify` part can be replaced with `VERIFY_BASE_URL`), not `verify.proshikhon.com`.
- `CERTIFICATE_SECRET` falls back to `JWT_REFRESH_SECRET`. Rotating either one makes older certificates fail the
  hash check, so set `CERTIFICATE_SECRET` once and keep it.
- The Open Badge is signed by a key derived from that secret, so the `did:key` is stable but the key is not held
  anywhere outside the server's configuration.
- A logo must be a PNG or JPEG on a public address (private and local addresses are refused, 2 MB, 3 s); a
  damaged PNG is left out rather than allowed to break the PDF. Non-Latin names need a font on the server (found
  on Windows; install Noto on Linux or set `CERTIFICATE_FONT`).
- The score and dates on a certificate are fixed when it is issued. A renewal is a new certificate, issued
  after the learner passes the new round.

Not built or not verified:

- Downloading media to the phone and playing it offline. The recorder, the encrypted store, signing and the
  sync are built and tested against the server, and the sync runs when the learner opens training, but no
  player screen records into them yet, so nothing is written there today. This needs a real device to build
  and check.
- The phone code was not built into an APK or run on a device or emulator (the encrypted store is tested only
  through its in-memory twin). SQLCipher adds native libraries to the APK; its size and the 144p / 2 GB RAM
  case are not measured.
- No Redis and no real queue worker were run. Memurai could not be installed here (the Windows permission
  prompt was cancelled).

## Sprint 6: hardening and load QA (§8 table, §9.2)

| Requirement | Where |
|---|---|
| CI harness: a Tenant A token cannot read, change or mint signed links for Tenant B's `module_segments`, `document_slides`, `quiz_responses` or certificates (§9.2 item 2) | `backend/test/tenant-isolation.e2e-spec.ts`, run with `npm run test:isolation` (107 tests, about 30 s) |
| 500 learners sending a heartbeat at the same instant | `backend/scripts/load-heartbeats.mjs`, run with `npm run test:load` |
| Low-bandwidth 144p | Measured on the real video worker output (below); the phone side is **not** verified |
| 2 GB RAM Android device | **Not verified**: no device or emulator here. Checklist in `docs/LOW_END_ANDROID_CHECKLIST.md` |

### Cross-tenant suite (`tenant-isolation.e2e-spec.ts`)

It starts the real application inside the test (no mocks), builds two organisations through the public API
(trainer, org admin and learner each; an uploaded video and PDF; a course with a checkpoint quiz; a job role
and rule; a watched segment; a quiz attempt; an offline device and signed batch; a graded answer and its
certificate) and then attacks from each side.

- **Database layer.** The 17 tables that carry `tenant_id` are checked from the catalogue: row-level security
  on and forced, a policy that tests `app.current_tenant_id` in both `USING` and `WITH CHECK`, and the API's
  database role is not a superuser, does not bypass RLS and owns nothing (it cannot disable RLS, drop a policy,
  `SET ROLE`, change `session_replication_role` or `row_security`). Then, per table: each tenant sees only its own
  rows; no tenant set, an empty, unknown or garbage one shows nothing; another tenant's rows cannot be updated,
  deleted, moved to another tenant or copied in by insert. The public certificate check can read exactly one
  row, by exact number, and write nothing. A test also fails if a table that should hold rows for both tenants
  is empty, so the checks cannot pass by finding nothing.
- **API layer.** About 40 calls in each direction (trainer authoring, media, slides, quizzes, grading queue,
  learner playback, session, quiz, attachment upload, certificate PDF, claim, admin job roles and rules) must
  answer 403 or 404 and must not mention the other tenant's labels or ids. Two answers are allowed to be
  neither (a heartbeat gets 409, assigning a course to a job role gets 400) only when they are identical to the
  answer for a made-up id, so they reveal nothing. List endpoints show nothing of the other organisation, an
  offline batch that names another tenant's segment credits 0 s, another tenant's device key is refused, and
  without a token every route answers 401. Afterwards the rows of both tenants are compared with before.
- **Signed media links.** Own link: 200. Tenant A's link on tenant B's file (and the reverse), `..` and encoded
  traversal, an altered signature, a widened grant, another tenant's grant with this signature, an expired
  grant, no signature, garbage: all refused. A narrow grant cannot read a sibling file (the certificate PDF), an
  upload grant cannot read and a read grant cannot upload.

**The suite found two real defects, both fixed:**

1. `GET /courses` (no sign-in) listed every organisation's company-training courses, with the organisation and
   instructor names, because courses made in the studio defaulted to `isPublic: true`. Studio courses are now
   created with `isPublic: false` (`course-authoring.service.ts`). The 21 seeded catalogue courses are the
   public marketplace and were left as they are. Any studio course already made before this fix is still
   public; there were none on this database.
2. `POST trainer/media/:id/tts-missing` answered 200 `{generated: 0}` for another tenant's (or a made-up)
   document. It now answers 404 (`voiceover.service.ts`).

**Mutation check.** To prove the suite can fail, row-level security was switched off on `quiz_responses` (as the
table owner, on this project's own database only). 8 tests failed: the catalogue audit, five per-table tests
and both API attack tests. It was switched back on straight away and confirmed on and forced.

What the suite does not prove:

- The older tables (courses, modules, lessons, notifications and others) have no `tenant_id` and no RLS. They
  are scoped in application code; the attack matrix covers them from the API, but the database would not stop
  a code mistake there. The proposal's four named tables are all under RLS.
- The public Open Badge contains the issuer's tenant UUID and the course UUID. This is by design (it is the
  credential's issuer and achievement id); the suite checks that nothing else about a person or tenant is shown.
- It runs on this computer's PostgreSQL 18 with the three roles from Sprint 1, not on a managed service.

### Load test (`load-heartbeats.mjs`)

500 learners in one organisation, each with a persistent connection, watch two 12 s segments in real time. The
**burst** segment has all 500 send each round at the same instant (two rounds), followed by a replay storm (each
learner's last heartbeat sent twice at once, 1000 requests). The **steady** segment has the same 500 learners
on their own clocks, started at a random moment. After that it reads the database and checks the proposal's
rules, not just that the server answered: every heartbeat 200 and none flagged, every segment completed, each
learner credited exactly 12 s, no integrity violation, one merged range, one play session per learner, and the
500 certificates issued once each.

Result of the last run, production build (`NODE_ENV=production`), API, web and PostgreSQL on one laptop
(Intel Core i7-10510U, 4 cores, 15.8 GB):

| Phase | Requests | p50 | p95 | p99 | Status |
|---|---|---|---|---|---|
| Burst, round 1 (500 at once) | 500 | 2760 ms | 4488 ms | 4627 ms | 500 x 200 |
| Burst, round 2 (500 at once) | 500 | 2639 ms | 4383 ms | 4530 ms | 500 x 200 |
| Replay storm | 1000 | 3226 ms | 4709 ms | 4845 ms | 956 x 200, 44 never connected |
| Steady, jittered | 1000 | 136 ms | 226 ms | 250 ms | 1000 x 200 |

All data checks passed, and all 500 certificates (PDF and QR code) were issued 30 s after the last heartbeat.

- **The proposal gives no latency target.** The limits in the script (burst p99 under 6000 ms, steady p99 under
  1500 ms) are my own assumptions. Change them with `LOAD_BURST_P99_MS` and `LOAD_STEADY_P99_MS`.
- **500 heartbeats in the same millisecond is harsher than the real load.** The proposal has every client send
  every 10 s of playback, so 500 learners arrive spread over the 10 s, which is what the steady phase does
  (p99 250 ms). The burst phase is the worst case on purpose.
- **44 of the 1000 storm requests could not open a TCP connection at all, even after 4 retries** (799 connects
  were refused at least once during the run and most succeeded on retry): Windows' accept queue overflowed on
  500 to 1000 new connections at one instant, before the request reached the application. The script counts the
  ones that never connected apart, and the replay-storm check covers every request the server did receive. A real deployment puts nginx or a load
  balancer in front, which is what the keep-alive settings below are for. Not tested on Linux.
- **The first run failed, and showed real problems.** Against the development server (it logs every SQL
  query to the console, which distorts a load test) heartbeats took 6 to 14 s and some failed with "Timed out
  fetching a new connection from the connection pool (limit 9)". A production build without that logging passed
  (the numbers above). Development mode is therefore not a valid place to run it; the script says so in its header.
- **Settings added while tuning:** the API's HTTP keep-alive timeout is 65 s (Node's default is 5 s, shorter than the
  gap between heartbeats, so every heartbeat would open a new connection; `src/main.ts`) and the nginx upstream
  keeps 64 connections open and sends `Connection: ""` (`nginx/nginx.conf`). The script was reworked in the same
  session (persistent connections, connect retry, jittered phase), so the improvement from the first production
  run (about a quarter of requests refused) cannot be credited to one change; nginx was not run here.
- **Not tested:** more than 500 learners, several API processes, a separate database host, Redis for the
  playback lock (the lock is kept in the database here), a managed PostgreSQL's pool limits. The Prisma pool is
  at its default (cpus x 2 + 1 = 9 on this machine); set `connection_limit` on `DATABASE_URL` for a bigger one.

### 144p and the low-end phone (measured and not measured)

Measured, by running the real video worker (`processVideo`) on the 24 s test clip (640x360 source):

| Item | Proposal | Measured |
|---|---|---|
| Ladder up to the source height | 144p plus higher | master playlist lists 360p and 144p (a 360p source gets no 480p or above) |
| 144p rendition | low-bandwidth rung | 256x144, H.264 High, AAC; 671,912 bytes for 24 s = 224 kbps overall (about 28 KB/s, 1.7 MB a minute) against a declared `BANDWIDTH` of 217.8 kbps |
| 360p rendition | | 691 kbps measured |
| Audio-only file | 64 kbps AAC | `audio.m4a`: 198,180 bytes for 24 s = 66 kbps |

Not measured (needs a device): that a 2 GB RAM Android phone plays 144p without being killed, the app's memory
use while it also writes the encrypted offline store, the APK size with SQLCipher, battery, and the real
network behaviour at 144p. `Mobile` has no Android licence accepted on this computer (`flutter doctor`: licence
status unknown), no emulator and no device, so these were not run. The steps to do so are in
`docs/LOW_END_ANDROID_CHECKLIST.md`.

Two things noticed while measuring, not changed: the master playlist lists 360p before 144p, so a player that
starts on the first entry begins at the higher rung (hls.js and ExoPlayer start by estimate; this should be
checked on the device); and the 64 kbps audio-only file is stored but is not a rendition in the HLS master,
so no player switches to it by itself.

## Where the website keeps its data (PostgreSQL, schema `web`)

Passwords are no longer among the website's data: see "One account for the website and the phone app" below.

Until now the website had a second, hidden database: a SQLite file (`web/data/proshikhon.db`) that held accounts,
sign-in credentials and sessions, settings, notifications, the platform-admin and organization-admin records, the
trainer studio documents (courses, modules, lessons, activity), support tickets and messages. Only the training
records (enrolments, progress, quizzes, certificates) were in PostgreSQL, so most of what a person did on the site
never reached PostgreSQL. All of it now does.

| Part | What it is |
|---|---|
| Database | database `proshikhon`, schema `web`, on the same server as the API (port 5432 on this computer) |
| Role | `proshikhon_web` owns schema `web` and has no access to `public` (the API's tables); `npm run db:local -- web` creates both and is safe to run again |
| Setting | `WEB_DATABASE_URL` in `web/.env.local`. Without it the site stops with a clear message; it never falls back to a file on its own. `WEB_DB=sqlite` is the explicit opt-out; `WEB_DB_SCHEMA` picks another schema (used for tests) |
| Driver | `web/pg-worker/`: the site's data layer is synchronous (it was written for `node:sqlite`), so `pg` runs on a worker thread and the calling thread waits for the answer (`Atomics.wait`) on one connection, which keeps `BEGIN` / `COMMIT` working. A query takes about 0.2 ms on this computer. |
| SQL | `translate.cjs` turns the SQLite dialect into PostgreSQL (placeholders, `INSERT OR REPLACE / IGNORE`, `LIKE`, `json_extract`, `PRAGMA table_info`, 64-bit integers, identity ids returned as `lastInsertRowid`). A statement that fails inside a transaction does not poison it, as in SQLite. A dropped connection (restart of PostgreSQL) is replaced on the next request |
| Tables | created by the site itself on first start from the `CREATE TABLE` statements in the code, under an advisory lock so two processes cannot race |
| Old data | `npm run db:import-sqlite` copies the SQLite file into schema `web` in one transaction and checks every row count. The file is only read and stays as a backup |

Checks, all passing: `npm run db:check` prepares every literal SQL statement in `web/src` (245) on PostgreSQL;
`npm test` has 11 translator tests; the browser suite (6 tests) and a smoke run of all 81 pages as four roles
and 40 API calls (sign-in, enrol, notes, posts, reviews, support tickets, settings, trainer studio actions,
creating, editing and deleting an organization with its admin sign-in) were run against the PostgreSQL-backed site
in development and production builds, and the rows were seen in `web` tables.

Not in PostgreSQL: uploaded files. Trainer and learner uploads, assignment submissions and message attachments are
files under `web/data/uploads`; course media is under `backend/storage/media`. Their records are in PostgreSQL,
their bytes are on this computer's disk. The tables of schema `web` are keyed by email and are not covered by the
API's row-level security (the role split keeps the two schemas apart instead). No backup job exists: use
`pg_dump` of database `proshikhon`.

## One account for the website and the phone app

The proposal has one backend (the NestJS API) with the website and the phone app as its two clients. The website
still had its own accounts and password hashes in schema `web`: signing up or changing a password on one side did
not exist on the other. Passwords are now only in the API.

| Action on the website | What the website calls (with `LEARNING_SERVICE_KEY`) |
|---|---|
| Sign in | `POST /internal/accounts/verify`; the website then makes its own session cookie as before |
| Sign up | `POST /internal/accounts` |
| Forgot password, reset | `POST /internal/accounts/exists`, then `POST /internal/accounts/password` |
| Change password | `verify` with the old one, then `password` |
| An administrator creates a sign-in or resets one | `POST /internal/accounts/provision` |

- The website keeps who may ask for what (roles, organizations, its 5-tries lock). The API refuses an administrator
  who reaches for a platform admin, another organization's member or somebody's personal account.
- Someone who registered on the phone gets a website record at the first website sign-in, with the name, role and
  organization the API knows.
- **A new password ends the other sign-ins.** The API now deletes the refresh tokens as well as ending the sessions;
  before, a phone stayed signed in after a password change or reset. The phone that changes its own password is
  given new tokens in the same answer.
- The website's `auth_credentials` table only records that an account has a password. Accounts that had a password
  only on the website get one in the API through "Forgot password" (on this machine there were none besides the demo
  accounts, whose passwords are the same on both sides).
- The demo accounts are not asked to change the demo password any more. An administrator's temporary password still
  is. **Remove the demo accounts before going live.**

Checks: `backend/test/web-accounts.e2e-spec.ts` (10 tests), and on the running website and API: the four demo
accounts, sign-up on either side then sign-in on the other, change and reset, an HR-made sign-in, a new organization
with its admin, and the takeover attempts refused. The browser suite (6) and the phone's live test (2) pass.

## One set of data for the website and the phone app

With one account, a change on either side now appears on the other. PostgreSQL holds one copy, behind the API: the
phone reads it as before, and the website keeps its tables in schema `web` as a working copy of it.

| Shared | Where it is kept | What is not shared |
|---|---|---|
| Name, phone, location, bio, date of birth, gender; photo | `users`; `user_records` (`photo`) | The website's education, skills, interests and social links; the phone's job title and employee id; department |
| Which courses are listed, with their outline, text and instructor | `courses` (`web_listed`), `modules`, `lessons` | Quizzes and their answers, resources, reviews |
| Lessons completed, courses enrolled in, learning time | `user_records` (`progress`, `activity`) | Quiz scores and attempts, assignment submissions, notes |
| Course-completion certificates | `user_records` (`certificate`) | The certificates of organisation training (Sprint 5), which have their own table |
| Course bookmarks | `user_records` (`bookmark`) | The website's lesson and playlist bookmarks |
| Theme, language, e-mail notifications | `user_records` (`settings`) | The website's time zone, visibility, marketing and two-factor switches and notification categories; the phone's learning preferences |
| Notifications, read and removed | `notifications`, `user_notification_states`, `user_records` (`notification`) | The website's sample notifications on the learner page |

- The website calls `POST /internal/sync` (service key) before it shows any of these, at most once a second per
  person, and `POST /internal/sync/change` when something changes (`web/src/lib/server/sharedAccount.ts`,
  `backend/src/modules/web-bridge/web-sync.service.ts`). It names a course by its own id (`courses.external_ref`) and a
  lesson by its number.
- **One catalogue.** The website sends its courses (the built-in ones and every course published in the studio) to
  `POST /internal/catalogue` when they change, and at least every 5 minutes while it is being used
  (`web/src/lib/server/catalogueShare.ts`, `backend/src/modules/web-bridge/web-catalogue.service.ts`). The phone asks
  `GET /courses?catalogue=web`, so it lists what the website lists. A course unpublished on the website leaves the
  list; it and anyone's progress in it are kept. The API's own sample courses stay in the database but are not listed
  in the phone app. Migrations `0006_web_catalogue` and `0007_web_instructor_name`.
- **One certificate per finished course.** The API makes it when a course is finished on the website, the phone app
  when it is finished there, and both show the same list. It replaces four sample certificates the website showed to
  everyone.
- **Learning time** is the length of the lessons finished, on both sides. The phone's Progress screen shows it under
  "All Time"; "This Week" and "This Month" count the days, which have what was learned on the phone and, from now on,
  on the website. Lessons finished on the website before this have no day in the phone's chart.
- What someone had only on the website (bookmarks, settings, profile fields the API had empty) is handed over once,
  and never over something the phone app already has. Completed lessons are sent on every sync and only ever added.
- The website shows a phone change on the next page load. The phone shows a website change when it comes back to the
  front or is opened.
- If the API cannot be reached while a page is open, the page shows the website's copy. A lesson or notification
  raised then is sent later; a profile, setting or bookmark change made then is replaced by the API's copy.
- **Lessons completed in the phone app are not watch-checked**, and they now count on the website too: the phone app
  has no watch tracking on its catalogue lessons.
- **The phone app does not have the website's module quizzes or the videos a trainer uploaded**, so those courses can
  be read and ticked off there, not tested or watched.
- The website's tasks, exams and messages on the learner pages are still sample data.
- A password changed on the phone does not close a website session that is already open; it ends when it expires.
- Signing in on the website needs the API to be running; it says "Sign-in is unavailable" when it is not.

Fixed on the way:

- **The phone's courses had no lessons.** `GET /courses` only counted modules, and the phone had lost its built-in
  sample lessons. It now asks for `GET /courses?include=curriculum` and reads every page. A quiz lesson, which comes
  without questions, is shown as reading.
- **Personal notifications were visible to a whole organization** in `GET /notifications` (a quiz result, a
  certificate): the broadcast rule did not require "no target person".
- **Any signed-in learner could send an announcement** to everyone through the website's `POST /api/notifications`;
  now only administrators can.
- The end-to-end suites now run one at a time: each removes all test accounts when it finishes, including those
  another suite was still using.

Also fixed: the phone's course pictures were blank (they named image files that do not exist; it now draws the
artwork the app already had), and it showed made-up lesson text, outcomes and ratings; the website's My Courses left out
courses with progress once any course had been published from the studio; a learner who had not enrolled got "page not
found" from a lesson link and is now sent to the course.

Checks: `backend/test/web-sync.e2e-spec.ts` (8 tests) and `web-catalogue.e2e-spec.ts` (6), scripts against the running
website and API (each change made on one side and read on the other), the browser suite (6), and the phone app built
for a browser. No phone or emulator was used.

## Where the phone app keeps its data (PostgreSQL through the API)

The Flutter app used to keep everything on the phone (Hive and SharedPreferences): its own accounts, passwords,
progress, bookmarks, certificates, community posts and a made-up course catalogue. Nothing reached PostgreSQL.
Now PostgreSQL is the source of truth for all of it. The phone keeps a cache so the app opens at once and works
offline, and everything is loaded from the server when someone signs in on a new phone.

| What | Where it is stored | How |
|---|---|---|
| Account, password, sessions | `users`, `sessions`, `refresh_tokens` in schema `public`; the same account and password as on the website (see "One account for the website and the phone app") | `/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/me`, `/auth/change-password`, `/auth/forgot-password`, `/auth/reset-password`. The phone keeps only the access and refresh token, in secure storage. The access token is renewed automatically (one renewal at a time) |
| Profile (name, phone, location, bio) | `users` | `PATCH /users/profile` |
| Department, job title, employee id, avatar colour, photo | `user_records` (`profile`, `photo`) | `/me/records` |
| Progress, bookmarks, learning time, downloads, certificates, settings (theme, language, learning preferences), notifications the app makes itself | `user_records`, one row per item, per person | `GET/PUT /me/records` |
| Notifications from the server | `notifications`, `user_notification_states` | `GET /notifications`, `POST /notifications/:id/read`, `POST /notifications/read-all`, `DELETE /notifications/:id` |
| Community questions, likes, answered | `community_posts` (row-level security by organization) | `/community/posts` |
| Organization membership | `organization_memberships` | `POST /me/organization` with the organization's join code |
| Courses and lessons | `courses`, `modules`, ... | `GET /courses?include=curriculum` (public); cached on the phone |
| Company training (videos, quizzes, offline watching) | the Sprint 3-5 tables | `/learner/*` directly with the app's own token; no second sign-in |

### `user_records` (migration `0005_phone_app_data`)

One row per person, collection and item: `(user_id, collection, record_id, data jsonb, deleted, client_at, updated_at)`.
Row-level security: a person can only see and write rows whose `user_id` equals `app.current_user_id`, which the API
sets from the access token (`TenantDb.asUser`); a mistake in the code cannot reach another person's rows. The API
accepts only known collections (`bookmark`, `progress`, `activity`, `offline`, `certificate`, `notification`,
`settings`, `profile`, `photo`), checks the id and the size of each item, clamps a phone clock that runs ahead, and
ignores an older write that arrives after a newer one. A deletion is a row with `deleted = true`, so another phone
learns about it.

- `GET /me/records?since=<updatedAt>&limit=` returns what changed, oldest first, with `hasMore`.
- `PUT /me/records` takes up to 200 items; each one is accepted or rejected on its own.

### Join codes (`tenants.join_code`)

Joining an organization needs its secret code, so a learner cannot enter an organization they do not belong to.
Each new organization gets a random 8-character code (no 0/O/1/I); organizations that already existed got an
8-character code from the migration. In development `node scripts/show-join-codes.mjs` (in `backend`) lists them. A platform admin or the organization's own admin can read it with `GET /organizations/:id` and replace
it with `POST /organizations/:id/join-code` (the old code stops working at once). The public
`/organizations/directory` never contains the code (tested). `POST /me/organization` is limited to 10 tries a minute
and refuses a full organization (`NO_SEATS_LEFT`) or a person who is already in another one.

### How the phone syncs (`Mobile/lib/data/sync/`)

- Every save happens on the phone first, then goes into an **outbox** stored in the phone's database. It is sent in
  batches of up to 100 about a second later; if there is no connection it waits, tries again every 20 seconds, when
  the app comes back to the front and at the next start. The same item saved twice is sent once, as the newest.
- After sign-in the phone loads **everything** from the server (`since` is reset); when the app opens it loads only
  what changed. A change still waiting in the outbox is never overwritten by a load.
- Signing out sends what is waiting (5 seconds at most), tells the server to end the session (the refresh token is
  revoked, so a copy of it cannot sign in again), and empties the person's data from the phone. The outbox and the
  public course list stay.
- Unsent changes of a person who is signed out stay stored and are sent at their next sign-in.
- When the server stops accepting the phone's sign-in (revoked, or the password was changed elsewhere), the app
  returns to the sign-in screen.

### What changed for the person using the app

- **Sign in with email** (the API has no phone-number login). The email address is the account's sign-in and can no
  longer be edited in the app.
- **Organization:** pick it by typing the code the organization's admin gave out. Choosing a name from the list without
  the code is refused.
- **Social sign-in** (Google, Facebook, Apple) fakes accounts locally, so it is switched off with a clear message until
  it is built on the server.
- **Forgot password:** the server creates a long reset code. It is shown on screen while `NODE_ENV=development`; no email
  is sent (the website's reset link works the same way), so in production this step needs an email service.
- **Community** needs a connection to ask or like; the list shows the last copy when offline.
- The built-in demo account button now fills a real server account (`niloy.debnath@example.com`).
- The made-up course catalogue, demo notifications and demo user are gone from the app (`test/fixtures/` keeps the
  catalogue for the tests only).

### Addresses

| Setting | Default | Change with |
|---|---|---|
| API | `http://10.0.2.2:4000/api/v1` on the Android emulator, `http://localhost:4000/api/v1` elsewhere | `--dart-define=API_URL=http://<computer>:4100/api/v1` |

On this computer the LMS API is on **4100** (4000 belongs to the CRM project), so run
`flutter run --dart-define=API_URL=http://10.0.2.2:4100/api/v1` on the emulator, or the computer's address on a real
phone (the API must listen on it and `CORS` does not matter for a phone).

### Checks

- `backend/test/phone-data.e2e-spec.ts`: 34 tests against PostgreSQL. A second phone loads what the first saved; an
  older write is ignored; bad items are rejected one by one; two people never see each other's rows (API and, as the
  limited database role, SQL); join code flow, full organization, code replacement, directory never shows the code;
  community posts are tenant-isolated and concurrent likes are not lost; signing out ends the refresh token.
- `backend/test/tenant-isolation.e2e-spec.ts` now lists `community_posts` in its audit of tables with a `tenant_id`
  (112 tests).
- `Mobile/test/sync_engine_test.dart` (20 tests: outbox, batches, retry, restart, newest wins, paging, waiting changes
  are not overwritten, calls queued for later) and `Mobile/test/api_client_test.dart` (11 tests: token renewal once for
  parallel calls, expired sign-in, offline, field errors, training with the app's sign-in).
- `Mobile/test/phone_data_live_test.dart` runs the real repositories on **two or three phones** (separate storage
  folders, separate sign-ins) against the running API and PostgreSQL: register, wrong password, sign in, join with a
  code, profile with photo, progress, bookmarks (add and remove), learning time, a download, a certificate, a
  notification, theme/language/preferences, a community question with a like, then sign out (the phone is empty),
  sign in on another phone and see all of it, change it there, and see the change on a third. A second test saves
  while the server cannot be reached and checks the change arrives when it can. It runs with
  `flutter test test/phone_data_live_test.dart --dart-define=LIVE_API_URL=http://localhost:4100/api/v1 --dart-define=LIVE_JOIN_CODE=<code of a test organization>`;
  without those it is skipped. The rows were then read back from PostgreSQL (activity 420 seconds, the deleted bookmark
  marked deleted, the post with one like).

### Not done or not tested

- **No phone or emulator was used.** The Flutter code was analysed (no issues), unit-tested and run on a computer
  against the real API; the screens were not driven on a device, and the SQLCipher offline-watch store only runs on a
  phone.
- Two phones saving the same course's progress at the same time keep the later save, not a merge. The same goes for the
  day's learning seconds.
- The sync loads everything on a new sign-in; for a very large history this should become paged by screen.
- Uploaded files (profile photos are stored as records up to 600 KB; trainer uploads are files on disk) are not in
  PostgreSQL.
