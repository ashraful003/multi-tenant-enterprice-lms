// Moves what the web app keeps in its own SQLite file (organizations, people, the built-in course
// catalogue and enrolments) into the API's PostgreSQL. The SQLite file is only read and stays as a
// backup. Safe to run again: everything is matched by name, e-mail or external id.
//   node scripts/import-web-data.mjs [path/to/proshikhon.db]
import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const here = dirname(fileURLToPath(import.meta.url));
const webRoot = resolve(here, '../../web');
const web = new DatabaseSync(process.argv[2] || resolve(webRoot, 'data/proshikhon.db'), { readOnly: true });
const db = new PrismaClient({ datasources: { db: { url: process.env.PLATFORM_DATABASE_URL } } });
const catalogue = await import(pathToFileURL(resolve(webRoot, 'src/lib/learner/catalog.ts')).href);

const rows = (sql, ...args) => web.prepare(sql).all(...args);
const slugify = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';
const counts = {};
const count = (key, by = 1) => (counts[key] = (counts[key] || 0) + by);

async function organization(name, extra = {}) {
  const found = await db.organization.findFirst({
    where: { OR: [{ name: { equals: name, mode: 'insensitive' } }, { slug: slugify(name) }] },
  });
  if (found) return found;
  count('organizations');
  return db.organization.create({ data: { name, slug: slugify(name), ...extra } });
}

// 1. organizations kept by the platform console
for (const row of rows("SELECT data FROM admin_records WHERE collection = 'organizations' AND deleted = 0")) {
  const org = JSON.parse(row.data);
  if (!org.name) continue;
  await organization(org.name, {
    plan: org.plan || 'Enterprise',
    maxSeats: Number(org.seatsTotal) || 100,
    contactEmail: org.adminEmail || null,
    isActive: String(org.status || 'Active').toLowerCase() === 'active',
  });
}

// 2. people, with the password they already use in the web app
const roleId = new Map((await db.role.findMany()).map((r) => [r.name, r.id]));
const unusable = () => bcrypt.hashSync(randomBytes(32).toString('base64url'), 10);
const learners = [];

for (const person of rows('SELECT email, role, full_name, phone, location, tenant, department FROM users')) {
  const email = person.email.toLowerCase();
  const credential = rows('SELECT salt, hash, temporary FROM auth_credentials WHERE email = ?', person.email)[0];
  const own = credential && !credential.temporary ? `scrypt:${credential.salt}:${credential.hash}` : null;

  let user = await db.user.findUnique({ where: { email } });
  if (!user) {
    user = await db.user.create({
      data: {
        email,
        fullName: person.full_name || email,
        phone: person.phone || '',
        location: person.location || '',
        passwordHash: own || unusable(),
        emailVerified: true,
        isSuperAdmin: person.role === 'platform_admin',
      },
    });
    count('people');
  } else if (own) {
    await db.user.update({ where: { id: user.id }, data: { passwordHash: own } });
  }

  const org = person.tenant ? await organization(person.tenant) : null;
  if (org) {
    const department = person.department
      ? await db.department.upsert({
          where: { organizationId_name: { organizationId: org.id, name: person.department } },
          update: {},
          create: { organizationId: org.id, name: person.department },
        })
      : null;
    await db.organizationMembership.upsert({
      where: { organizationId_userId: { organizationId: org.id, userId: user.id } },
      update: { role: person.role },
      create: { organizationId: org.id, userId: user.id, departmentId: department?.id, role: person.role },
    });
    if (person.role === 'learner') learners.push({ email: person.email, userId: user.id, tenantId: org.id });
  }
  const role = roleId.get(person.role);
  if (role && !(await db.userRole.findFirst({ where: { userId: user.id } }))) {
    await db.userRole.create({ data: { userId: user.id, roleId: role, organizationId: org?.id } });
  }
}

// 3. the built-in catalogue belongs to the web app's organization
const owner = await organization(catalogue.allCourses.length ? 'Acme Corp' : 'PROSHIKHON');
const LEVEL = { Intermediate: 'INTERMEDIATE', Advanced: 'ADVANCED' };
const courseIds = new Map();

for (const course of catalogue.allCourses) {
  let saved = await db.course.findUnique({ where: { externalRef: course.id } });
  if (saved) {
    courseIds.set(course.id, saved.id);
    continue;
  }
  const category = await db.courseCategory.upsert({
    where: { name: course.category },
    update: {},
    create: { name: course.category, slug: `${slugify(course.category)}-${randomBytes(2).toString('hex')}` },
  });
  saved = await db.course.create({
    data: {
      externalRef: course.id,
      organizationId: owner.id,
      categoryId: category.id,
      title: course.title,
      subtitle: course.subtitle,
      slug: `${slugify(course.id)}-web`,
      summary: course.summary,
      about: course.about,
      level: LEVEL[course.level] || 'BEGINNER',
      durationLabel: course.durationLabel,
      hours: course.hours,
      coverArt: course.cover,
      status: 'PUBLISHED',
      requirementsJson: course.requirements,
      learnObjectivesJson: course.learn,
    },
  });
  count('courses');
  courseIds.set(course.id, saved.id);

  for (const module of course.modules) {
    const savedModule = await db.courseModule.create({
      data: {
        courseId: saved.id,
        moduleNumber: module.number,
        position: module.number,
        title: module.title,
        subtitle: module.subtitle,
        estimatedHours: module.estimatedHours,
        art: module.art,
        lessons: {
          create: module.lessons.map((lesson, position) => ({
            title: lesson.title,
            subtitle: lesson.subtitle,
            lessonNumber: lesson.number,
            kind: lesson.kind.toUpperCase(),
            durationMinutes: lesson.minutes,
            durationLabel: lesson.durationLabel,
            about: lesson.about,
            position,
            articleJson: lesson.article,
          })),
        },
      },
    });
    count('modules');
    count('lessons', module.lessons.length);

    // the module quiz becomes the module's final exam
    if (module.quiz?.questions?.length) {
      await db.sectionQuiz.create({
        data: {
          tenantId: owner.id,
          moduleId: savedModule.id,
          title: module.quiz.title,
          passThresholdPct: module.quiz.passingPercent,
          timeLimitSec: module.quiz.timeLimitMinutes ? module.quiz.timeLimitMinutes * 60 : null,
          questions: {
            create: module.quiz.questions.map((q, sortOrder) => ({
              tenantId: owner.id,
              questionType: 'MCQ_SINGLE',
              prompt: q.prompt,
              optionsJson: { options: q.options.map((text, i) => ({ id: `o${i}`, text })) },
              answerKeyJson: { correctOptionId: `o${q.answer}` },
              explanation: q.explanation,
              sortOrder,
            })),
          },
        },
      });
      count('quizzes');
    }
  }
}

// 4. enrolments: the web app enrols every learner in its base courses, plus what they chose
for (const learner of learners) {
  const chosen = rows('SELECT course_id FROM learner_enrollments WHERE email = ?', learner.email).map((r) => r.course_id);
  for (const ref of new Set([...catalogue.enrolledCourseIds, ...chosen])) {
    const courseId = courseIds.get(ref);
    const course = courseId && (await db.course.findUnique({ where: { id: courseId } }));
    if (!course || course.organizationId !== learner.tenantId) continue;
    if (await db.enrollment.findFirst({ where: { userId: learner.userId, courseId } })) continue;
    await db.enrollment.create({
      data: {
        userId: learner.userId,
        courseId,
        organizationId: learner.tenantId,
        assignmentSource: chosen.includes(ref) ? 'SELF_ELECTIVE' : 'ADMIN_ASSIGNED',
      },
    });
    count('enrolments');
  }
}

const authored = rows("SELECT COUNT(*) AS n FROM courses")[0].n;
console.log('Imported:', Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(', ') || 'nothing new');
if (authored) console.log(`Note: ${authored} trainer-authored web courses were not imported; rebuild them in the new studio.`);
await db.$disconnect();
