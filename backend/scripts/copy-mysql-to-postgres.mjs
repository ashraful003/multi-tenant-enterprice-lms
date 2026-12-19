// One-off: copies the data of the earlier MySQL database into PostgreSQL. MySQL is only read.
//   npx prisma generate --schema <the old mysql schema, with output = "./mysql-client">
//   node scripts/copy-mysql-to-postgres.mjs <path to that generated client>
import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);
const { PrismaClient: MySql } = require(resolve(process.argv[2]));
const { PrismaClient: Postgres, Prisma } = require('@prisma/client');

const from = new MySql({ datasources: { db: { url: process.env.MYSQL_DATABASE_URL } } });
const to = new Postgres({ datasources: { db: { url: process.env.PLATFORM_DATABASE_URL } } });

const ORDER = [
  'organization', 'department', 'user', 'accountSetting', 'role', 'permission', 'rolePermission', 'userRole',
  'session', 'refreshToken', 'passwordResetToken', 'courseCategory', 'course', 'courseModule', 'lesson',
  'learningMaterial', 'organizationMembership', 'enrollment', 'lessonProgress', 'assessment', 'question',
  'answerOption', 'assessmentAttempt', 'assignmentSubmission', 'certificate', 'notification',
  'userNotificationState', 'notificationPreference', 'conversation', 'conversationParticipant', 'message',
  'fileAsset', 'metaIntegration', 'metaWebhookEvent', 'auditLog', 'learnerLessonRecord',
];

const isUuid = (value) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
const fields = new Map(Prisma.dmmf.datamodel.models.map((m) => [m.name, m.fields]));
const ids = new Map(); // old non-UUID id -> new UUID
const uuid = (value) => {
  if (value == null || isUuid(value)) return value;
  if (!ids.has(value)) ids.set(value, randomUUID());
  return ids.get(value);
};

const tenantByUser = new Map();
const tenantByCourse = new Map();
let skipped = 0;

for (const model of ORDER) {
  const name = model[0].toUpperCase() + model.slice(1);
  const columns = fields.get(name).filter((f) => f.kind !== 'object');
  let rows = await from[model].findMany();
  if (model === 'organizationMembership') rows.forEach((r) => tenantByUser.set(r.userId, r.organizationId));
  if (model === 'course') rows.forEach((r) => tenantByCourse.set(r.id, r.organizationId));

  rows = rows.flatMap((row) => {
    const out = {};
    for (const column of columns) {
      const value = row[column.name];
      if (value === null || value === undefined) continue; // the column keeps its default or NULL
      out[column.name] = column.nativeType?.[0] === 'Uuid' ? uuid(value) : value;
    }
    if (model === 'enrollment' || model === 'certificate') {
      // tenant data needs a tenant: the learner's organization, else the course's
      out.organizationId ??= uuid(tenantByUser.get(row.userId) ?? tenantByCourse.get(row.courseId));
      if (!out.organizationId) {
        skipped++;
        return [];
      }
    }
    if (model === 'enrollment' && row.status === 'ACTIVE') {
      out.status = row.progressPercent > 0 ? 'IN_PROGRESS' : 'NOT_STARTED';
    }
    return [out];
  });

  if (!rows.length) continue;
  const { count } = await to[model].createMany({ data: rows, skipDuplicates: true });
  console.log(`${model}: ${count} of ${rows.length}`);
}

// memberships are copied after courses, so enrolments that waited for them are resolved above
console.log(`ids converted to UUID: ${ids.size}; rows without any organization: ${skipped}`);
await from.$disconnect();
await to.$disconnect();
