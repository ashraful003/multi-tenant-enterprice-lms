import { Injectable } from '@nestjs/common';
import { CourseStatus, Prisma } from '@prisma/client';
import { PlatformPrismaService } from '../../database/tenant-db';
import { CatalogueCourse, CatalogueDto } from './web-catalogue.dto';

const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';

/**
 * Courses are written on the website. This copies the ones it offers into the API's tables, where the phone app
 * reads them, so both show the same courses. A course or lesson already here is updated in place: progress on
 * the phone is recorded against the lesson's id.
 */
@Injectable()
export class WebCatalogueService {
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private prisma: PlatformPrismaService) {}

  publish(dto: CatalogueDto) {
    // one publish at a time: two at once would both add a new lesson
    const run = this.queue.then(() => this.apply(dto));
    this.queue = run.catch(() => undefined);
    return run;
  }

  private async apply({ courses }: CatalogueDto) {
    for (const course of courses) {
      await this.prisma.$transaction((tx) => this.save(tx, course), { timeout: 60_000 });
    }
    const { count } = await this.prisma.course.updateMany({
      where: { webListed: true, OR: [{ externalRef: null }, { externalRef: { notIn: courses.map((c) => c.ref) } }] },
      data: { webListed: false },
    });
    return { listed: courses.length, removed: count };
  }

  private async save(tx: Prisma.TransactionClient, course: CatalogueCourse) {
    const category =
      (await tx.courseCategory.findFirst({ where: { name: { equals: course.category, mode: 'insensitive' } } })) ??
      (await tx.courseCategory.create({
        data: { name: course.category, slug: `${slugify(course.category)}-${course.category.length}` },
      }));
    const instructor = course.instructorEmail
      ? await tx.user.findUnique({
          where: { email: course.instructorEmail.toLowerCase() },
          select: { id: true, memberships: { select: { organizationId: true }, take: 1 } },
        })
      : null;

    const data = {
      title: course.title,
      subtitle: course.subtitle,
      summary: course.summary,
      about: course.about,
      categoryId: category.id,
      level: course.level,
      durationLabel: course.durationLabel,
      hours: course.hours,
      coverArt: course.cover,
      instructorName: course.instructorName,
      rating: course.rating,
      reviewsCount: course.reviewsCount,
      enrolledLearners: course.enrolledLearners,
      isRecommended: course.recommended,
      requirementsJson: course.requirements,
      learnObjectivesJson: course.learn,
      status: CourseStatus.PUBLISHED,
      isPublic: true,
      webListed: true,
      ...(instructor ? { instructorId: instructor.id } : {}),
    };

    const found = await tx.course.findUnique({ where: { externalRef: course.ref } });
    const saved = found
      ? await tx.course.update({ where: { id: found.id }, data })
      : await tx.course.create({
          data: {
            ...data,
            externalRef: course.ref,
            slug: `${slugify(course.ref)}-web`,
            organizationId: instructor?.memberships[0]?.organizationId ?? null,
          },
        });

    const courseVersion = saved.version;
    const existing = await tx.lesson.findMany({
      where: { module: { courseId: saved.id, courseVersion } },
      select: { id: true, externalRef: true, lessonNumber: true },
    });
    const byRef = new Map(existing.filter((l) => l.externalRef).map((l) => [l.externalRef!, l.id]));
    // lessons imported before they carried the website's id are recognised by their number
    const byNumber = new Map(existing.filter((l) => !l.externalRef).map((l) => [l.lessonNumber, l.id]));
    const kept = new Set<string>();

    for (const module of course.modules) {
      const fields = { title: module.title, subtitle: module.subtitle, position: module.number };
      const savedModule = await tx.courseModule.upsert({
        where: { courseId_courseVersion_moduleNumber: { courseId: saved.id, courseVersion, moduleNumber: module.number } },
        update: fields,
        create: { ...fields, courseId: saved.id, courseVersion, moduleNumber: module.number },
      });

      for (const [position, lesson] of module.lessons.entries()) {
        const row = {
          moduleId: savedModule.id,
          externalRef: lesson.ref,
          lessonNumber: lesson.number,
          title: lesson.title,
          subtitle: lesson.subtitle,
          about: lesson.about,
          kind: lesson.kind,
          durationMinutes: lesson.minutes,
          durationLabel: lesson.durationLabel,
          objectivesJson: lesson.objectives,
          topicsJson: lesson.topics,
          articleJson: lesson.article as Prisma.InputJsonValue,
          position,
        };
        const id = byRef.get(lesson.ref) ?? byNumber.get(lesson.number);
        if (id && !kept.has(id)) {
          await tx.lesson.update({ where: { id }, data: row });
          kept.add(id);
        } else {
          kept.add((await tx.lesson.create({ data: row, select: { id: true } })).id);
        }
      }
    }

    await tx.lesson.deleteMany({ where: { id: { in: existing.map((l) => l.id).filter((id) => !kept.has(id)) } } });
    await tx.courseModule.deleteMany({
      where: { courseId: saved.id, courseVersion, moduleNumber: { notIn: course.modules.map((m) => m.number) } },
    });
  }
}
