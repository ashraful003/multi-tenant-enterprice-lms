// Prints each organization's join code (development): the code a learner types in the phone app to join it.
// The codes are secrets of the organizations; the public directory never contains them.
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const db = new PrismaClient({ datasources: { db: { url: process.env.PLATFORM_DATABASE_URL } } });
const orgs = await db.organization.findMany({
  where: { isActive: true, NOT: { name: { startsWith: 'Test Org ' } } },
  select: { name: true, joinCode: true, usedSeats: true, maxSeats: true },
  orderBy: { name: 'asc' },
});
for (const o of orgs) console.log(`${(o.joinCode ?? '(none)').padEnd(9)} ${o.name} (${o.usedSeats}/${o.maxSeats} seats)`);
await db.$disconnect();
