// Removes what the end-to-end tests create in a development database: accounts
// antiskip-test-*@example.com, their uploads, courses titled "E2E …" and "Test Org …" tenants.
import 'dotenv/config';
import { rm } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';

const db = new PrismaClient({ datasources: { db: { url: process.env.PLATFORM_DATABASE_URL } } });
const media = resolve(process.env.MEDIA_DIR || join(dirname(fileURLToPath(import.meta.url)), '../storage/media'));

const testUser = { email: { startsWith: 'antiskip-test-', endsWith: '@example.com' } };
const users = (await db.user.findMany({ where: testUser, select: { id: true } })).map((u) => u.id);
const courses = await db.course.deleteMany({
  where: { OR: [{ title: { startsWith: 'E2E ' } }, { title: { contains: ' e2e ' } }] },
});

const assets = await db.mediaAsset.findMany({ where: { uploadedBy: { in: users } } });
await db.mediaAsset.deleteMany({ where: { id: { in: assets.map((a) => a.id) } } });
for (const asset of assets) {
  await rm(join(media, asset.rawS3Key), { force: true });
  await rm(join(media, 't', asset.tenantId, 'assets', asset.id), { recursive: true, force: true });
}

// notices to one person are not tied to the account row, so they do not go with it
await db.notification.deleteMany({ where: { targetUserId: { in: users } } });
const { count } = await db.user.deleteMany({ where: testUser });
const orgs = await db.organization.deleteMany({ where: { name: { startsWith: 'Test Org ' } } });
console.log(
  `removed ${count} test account(s), ${courses.count} course(s), ${assets.length} upload(s), ${orgs.count} organization(s)`,
);
await db.$disconnect();
