import { BadRequestException, Injectable, UnprocessableEntityException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomBytes, randomUUID } from 'crypto';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { PrismaService } from '../../database/prisma.service';
import { TenantDb, Tx } from '../../database/tenant-db';
import { editableCourse, editableModule, editingVersion } from './authoring-access';
import { CourseDto, CourseUpdateDto, ModuleDto, SegmentDto } from './authoring.dto';
import { assertModulesPublishable } from './publish-gate';
import { planSegments } from './segment.rules';

const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80) || 'course';

@Injectable()
export class CourseAuthoringService {
  constructor(
    private prisma: PrismaService,
    private db: TenantDb,
  ) {}

  /** Courses this person can author, with how far each one is. */
  list(user: AuthenticatedUser, tenantId: string) {
    return this.db.run(tenantId, async (tx) => {
      const courses = await tx.course.findMany({
        where: {
          organizationId: tenantId,
          ...(user.role === 'trainer' ? { OR: [{ instructorId: user.id }, { instructorId: null }] } : {}),
        },
        include: { modules: { include: { _count: { select: { segments: true, lessons: true } } } } },
        orderBy: { updatedAt: 'desc' },
      });
      return courses.map((course) => {
        const modules = course.modules.filter((m) => m.courseVersion === editingVersion(course));
        return {
          id: course.id,
          title: course.title,
          status: course.status,
          version: course.version,
          draftVersion: course.draftVersion,
          catalogVisibility: course.catalogVisibility,
          moduleCount: modules.length,
          segmentCount: modules.reduce((sum, m) => sum + m._count.segments, 0),
        };
      });
    });
  }

  tree(user: AuthenticatedUser, tenantId: string, courseId: string) {
    return this.db.run(tenantId, async (tx) => {
      const course = await editableCourse(tx, user, tenantId, courseId);
      const modules = await tx.courseModule.findMany({
        where: { courseId, courseVersion: editingVersion(course) },
        orderBy: [{ position: 'asc' }, { moduleNumber: 'asc' }],
        include: {
          _count: { select: { lessons: true } },
          segments: {
            orderBy: { sortOrder: 'asc' },
            include: {
              asset: {
                select: {
                  id: true,
                  originalFilename: true,
                  assetType: true,
                  totalDurationSec: true,
                  pageCount: true,
                },
              },
              slides: { select: { id: true, pageNumber: true, audioDurationSec: true } },
              quiz: { select: { id: true, title: true } },
            },
          },
        },
      });
      return {
        id: course.id,
        title: course.title,
        summary: course.summary,
        status: course.status,
        version: course.version,
        draftVersion: course.draftVersion,
        catalogVisibility: course.catalogVisibility,
        passingScore: course.passingScore,
        validityMonths: course.validityMonths,
        locked: course.status === 'PUBLISHED' && !course.draftVersion,
        modules,
      };
    });
  }

  create(user: AuthenticatedUser, tenantId: string, dto: CourseDto) {
    return this.prisma.course.create({
      data: {
        organizationId: tenantId,
        // company training belongs to the organisation: it must never appear in the public catalogue
        isPublic: false,
        instructorId: user.role === 'trainer' ? user.id : null,
        title: dto.title,
        summary: dto.summary ?? '',
        slug: `${slugify(dto.title)}-${randomBytes(4).toString('hex')}`,
        catalogVisibility: dto.catalogVisibility,
        passingScore: dto.passingScore,
        validityMonths: dto.validityMonths ?? null,
      },
    });
  }

  update(user: AuthenticatedUser, tenantId: string, courseId: string, dto: CourseUpdateDto) {
    return this.db.run(tenantId, async (tx) => {
      await editableCourse(tx, user, tenantId, courseId);
      return tx.course.update({ where: { id: courseId }, data: dto });
    });
  }

  addModule(user: AuthenticatedUser, tenantId: string, courseId: string, dto: ModuleDto) {
    return this.db.run(tenantId, async (tx) => {
      const course = await editableCourse(tx, user, tenantId, courseId);
      if (course.status === 'PUBLISHED' && !course.draftVersion) {
        throw new BadRequestException({
          code: 'VERSION_LOCKED',
          message: 'Create a new draft version first',
        });
      }
      const courseVersion = editingVersion(course);
      const last = await tx.courseModule.findFirst({
        where: { courseId, courseVersion },
        orderBy: { moduleNumber: 'desc' },
      });
      const number = (last?.moduleNumber ?? 0) + 1;
      return tx.courseModule.create({
        data: {
          courseId,
          courseVersion,
          moduleNumber: number,
          position: number,
          title: dto.title,
          subtitle: dto.subtitle,
        },
      });
    });
  }

  removeModule(user: AuthenticatedUser, tenantId: string, moduleId: string) {
    return this.db.run(tenantId, async (tx) => {
      await editableModule(tx, user, tenantId, moduleId);
      await tx.courseModule.delete({ where: { id: moduleId } });
      return { id: moduleId };
    });
  }

  /** Atomically replaces a module's segment list (§5.2). Segments keep their id when it is sent. */
  saveSegments(user: AuthenticatedUser, tenantId: string, moduleId: string, segments: SegmentDto[]) {
    return this.db.run(tenantId, async (tx) => {
      await editableModule(tx, user, tenantId, moduleId);
      const assetIds = [...new Set(segments.map((s) => s.mediaAssetId))];
      const assets = await tx.mediaAsset.findMany({ where: { id: { in: assetIds }, tenantId } });
      const slides = await tx.documentSlide.findMany({
        where: { mediaAssetId: { in: assetIds } },
        include: { segment: { select: { moduleId: true, module: { select: { title: true } } } } },
      });
      const existing = await tx.moduleSegment.findMany({ where: { moduleId }, select: { id: true } });

      const { errors, planned } = planSegments(segments, assets, slides);
      for (const segment of planned) {
        if (segment.segmentType !== 'DOC_SLIDE_GROUP') continue;
        const used = slides.find(
          (s) =>
            s.mediaAssetId === segment.mediaAssetId &&
            s.pageNumber >= segment.slideStartPage! &&
            s.pageNumber <= segment.slideEndPage! &&
            s.segment &&
            s.segment.moduleId !== moduleId,
        );
        if (used) {
          errors.push(
            `Page ${used.pageNumber} is already used in "${used.segment!.module.title}". Upload the document again to reuse it.`,
          );
        }
      }
      const known = new Set(existing.map((s) => s.id));
      if (segments.some((s) => s.id && !known.has(s.id)))
        errors.push('A segment no longer exists; reload and try again');
      if (errors.length) {
        throw new UnprocessableEntityException({
          code: 'INVALID_SEGMENTS',
          message: errors.join('; '),
          details: { errors },
        });
      }

      await tx.moduleSegment.deleteMany({
        where: { moduleId, id: { notIn: planned.map((s) => s.id).filter(Boolean) as string[] } },
      });
      await tx.documentSlide.updateMany({ where: { segment: { moduleId } }, data: { segmentId: null } });

      for (const [sortOrder, segment] of planned.entries()) {
        const { id, ...fields } = segment;
        // the request schema guarantees the required fields; non-strict mode cannot see that
        const data = { ...fields, sortOrder, tenantId, moduleId } as Prisma.ModuleSegmentUncheckedCreateInput;
        const saved = id
          ? await tx.moduleSegment.update({ where: { id }, data })
          : await tx.moduleSegment.create({ data: { id: randomUUID(), ...data } });
        if (saved.segmentType === 'DOC_SLIDE_GROUP') {
          await tx.documentSlide.updateMany({
            where: {
              mediaAssetId: saved.mediaAssetId,
              pageNumber: { gte: saved.slideStartPage!, lte: saved.slideEndPage! },
            },
            data: { segmentId: saved.id },
          });
        }
      }
      return tx.moduleSegment.findMany({ where: { moduleId }, orderBy: { sortOrder: 'asc' } });
    });
  }

  /**
   * §8 versioning: copies the published curriculum into a draft. Learners already enrolled stay on
   * the version they started. Document slides are copied too (the files themselves are shared).
   */
  newVersion(user: AuthenticatedUser, tenantId: string, courseId: string) {
    return this.db.run(tenantId, async (tx) => {
      const course = await editableCourse(tx, user, tenantId, courseId);
      if (course.draftVersion) return { draftVersion: course.draftVersion };
      if (course.status !== 'PUBLISHED') return { draftVersion: null };

      const draftVersion = course.version + 1;
      await this.copyCurriculum(tx, tenantId, courseId, course.version, draftVersion);
      await tx.course.update({ where: { id: courseId }, data: { draftVersion } });
      return { draftVersion };
    });
  }

  private async copyCurriculum(tx: Tx, tenantId: string, courseId: string, from: number, to: number) {
    const modules = await tx.courseModule.findMany({
      where: { courseId, courseVersion: from },
      include: {
        lessons: true,
        sectionQuizzes: { include: { questions: true } },
        segments: { include: { slides: true, quiz: { include: { questions: true } } } },
      },
    });
    const assetCopies = new Map<string, string>();

    for (const module of modules) {
      const { id: _id, lessons, sectionQuizzes, segments, createdAt: _c, updatedAt: _u, ...fields } = module;
      const copy = await tx.courseModule.create({
        data: {
          ...fields,
          courseVersion: to,
          lessons: {
            create: lessons.map(({ id: _l, moduleId: _m, createdAt: _lc, updatedAt: _lu, ...lesson }) => ({
              ...lesson,
              articleJson: lesson.articleJson ?? undefined,
            })),
          },
        },
      });

      const copyQuiz = async (quiz: (typeof sectionQuizzes)[number], segmentId: string | null) => {
        const { id: _q, questions, createdAt: _qc, moduleId: _qm, segmentId: _qs, ...rest } = quiz;
        await tx.sectionQuiz.create({
          data: {
            ...rest,
            moduleId: copy.id,
            segmentId,
            questions: {
              create: questions.map(({ id: _i, quizId: _z, ...question }) => ({
                ...question,
                optionsJson: question.optionsJson ?? undefined,
                answerKeyJson: question.answerKeyJson ?? undefined,
                rubricJson: question.rubricJson ?? undefined,
              })),
            },
          },
        });
      };

      for (const segment of segments) {
        const { id: _s, slides, quiz, createdAt: _sc, moduleId: _sm, mediaAssetId, ...rest } = segment;
        let assetId = mediaAssetId;
        if (slides.length) {
          // a slide belongs to one segment, so the draft needs its own slide rows
          assetId = assetCopies.get(mediaAssetId) ?? (await this.copyAsset(tx, mediaAssetId));
          assetCopies.set(mediaAssetId, assetId);
        }
        const created = await tx.moduleSegment.create({
          data: { ...rest, mediaAssetId: assetId, moduleId: copy.id, tenantId },
        });
        if (slides.length) {
          await tx.documentSlide.updateMany({
            where: { mediaAssetId: assetId, pageNumber: { in: slides.map((s) => s.pageNumber) } },
            data: { segmentId: created.id },
          });
        }
        if (quiz) await copyQuiz(quiz, created.id);
      }
      for (const quiz of sectionQuizzes.filter((q) => !q.segmentId)) await copyQuiz(quiz, null);
    }
  }

  private async copyAsset(tx: Tx, assetId: string) {
    const {
      id: _id,
      createdAt: _c,
      updatedAt: _u,
      slides,
      ...asset
    } = await tx.mediaAsset.findUniqueOrThrow({
      where: { id: assetId },
      include: { slides: true },
    });
    const copy = await tx.mediaAsset.create({ data: asset });
    await tx.documentSlide.createMany({
      data: slides.map(({ id: _s, segmentId: _g, updatedAt: _su, ...slide }) => ({
        ...slide,
        mediaAssetId: copy.id,
      })),
    });
    return copy.id;
  }

  /** Validates every module of the version being edited, then makes that version live. */
  private async publish(tx: Tx, course: { id: string; version: number; draftVersion: number | null }) {
    const version = editingVersion(course);
    const modules = await tx.courseModule.findMany({
      where: { courseId: course.id, courseVersion: version },
      include: { _count: { select: { segments: true, lessons: true } } },
    });
    const empty = modules.filter((m) => !m._count.segments && !m._count.lessons);
    if (!modules.length || empty.length) {
      throw new UnprocessableEntityException({
        code: 'MODULE_NOT_PUBLISHABLE',
        message: modules.length
          ? `Add content to: ${empty.map((m) => m.title).join(', ')}`
          : 'Add at least one module before publishing',
      });
    }
    await assertModulesPublishable(
      tx,
      modules.map((m) => m.id),
    );
    await tx.course.update({
      where: { id: course.id },
      data: { status: 'PUBLISHED', version, draftVersion: null },
    });
    return { courseId: course.id, status: 'PUBLISHED', version };
  }

  publishCourse(user: AuthenticatedUser, tenantId: string, courseId: string) {
    return this.db.run(tenantId, async (tx) =>
      this.publish(tx, await editableCourse(tx, user, tenantId, courseId)),
    );
  }

  /** POST /trainer/modules/:moduleId/publish: the module is checked, and its course goes live. */
  publishModule(user: AuthenticatedUser, tenantId: string, moduleId: string) {
    return this.db.run(tenantId, async (tx) => {
      const module = await tx.courseModule.findUniqueOrThrow({ where: { id: moduleId } });
      const course = await editableCourse(tx, user, tenantId, module.courseId);
      await assertModulesPublishable(tx, [moduleId]);
      return this.publish(tx, course);
    });
  }
}
