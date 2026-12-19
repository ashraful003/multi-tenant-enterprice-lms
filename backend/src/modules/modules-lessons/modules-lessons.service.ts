import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { TenantDb } from '../../database/tenant-db';
import { latestEnrollment, OPEN_STATUSES } from '../enrollments/enrollment.rules';
import {
  CreateModuleDto,
  UpdateModuleDto,
  CreateLessonDto,
  UpdateLessonDto,
  CreateMaterialDto,
} from './modules-lessons.dto';

@Injectable()
export class ModulesLessonsService {
  constructor(
    private prisma: PrismaService,
    private db: TenantDb,
  ) {}

  // Module Methods
  async createModule(dto: CreateModuleDto) {
    const course = await this.prisma.course.findUnique({ where: { id: dto.courseId } });
    if (!course) throw new NotFoundException('Course not found');

    return this.prisma.courseModule.create({
      data: {
        courseId: dto.courseId,
        title: dto.title,
        subtitle: dto.subtitle,
        moduleNumber: dto.moduleNumber,
        level: dto.level,
        estimatedHours: dto.estimatedHours,
        targetDate: dto.targetDate,
        proTip: dto.proTip,
        art: dto.art,
        position: dto.position,
      },
    });
  }

  async updateModule(id: string, dto: UpdateModuleDto) {
    const mod = await this.prisma.courseModule.findUnique({ where: { id } });
    if (!mod) throw new NotFoundException('Module not found');

    return this.prisma.courseModule.update({
      where: { id },
      data: dto,
    });
  }

  async deleteModule(id: string) {
    return this.prisma.courseModule.delete({ where: { id } });
  }

  // Lesson Methods
  async createLesson(dto: CreateLessonDto) {
    const mod = await this.prisma.courseModule.findUnique({ where: { id: dto.moduleId } });
    if (!mod) throw new NotFoundException('Module not found');

    return this.prisma.lesson.create({
      data: {
        moduleId: dto.moduleId,
        title: dto.title,
        subtitle: dto.subtitle,
        lessonNumber: dto.lessonNumber,
        kind: dto.kind,
        durationMinutes: dto.durationMinutes,
        durationLabel: dto.durationLabel,
        about: dto.about,
        objectivesJson: dto.objectives as any,
        topicsJson: dto.topics as any,
        articleJson: dto.article ? (dto.article as any) : undefined,
        transcriptJson: dto.transcript ? (dto.transcript as any) : undefined,
        videoUrl: dto.videoUrl,
        mediaFileId: dto.mediaFileId,
        position: dto.position,
        isPreview: dto.isPreview,
      },
    });
  }

  async getLesson(id: string, userId?: string, isStaff = false) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id },
      include: {
        module: {
          include: {
            course: true,
          },
        },
        materials: true,
        assessments: {
          include: {
            questions: {
              select: {
                id: true,
                prompt: true,
                questionType: true,
                points: true,
                position: true,
                options: {
                  select: { id: true, text: true, position: true },
                },
              },
            },
          },
        },
      },
    });

    if (!lesson) throw new NotFoundException('Lesson not found');

    // Access check:
    // If not preview and not staff, user must be enrolled in course!
    if (!lesson.isPreview && !isStaff) {
      if (!userId) {
        throw new ForbiddenException('You must be logged in and enrolled in the course to view this lesson');
      }

      const tenantId = await this.db.tenantOf(userId);
      const enrollment = tenantId
        ? await this.db.run(tenantId, (tx) => latestEnrollment(tx, userId, lesson.module.courseId))
        : null;

      if (!enrollment || !OPEN_STATUSES.includes(enrollment.status)) {
        throw new ForbiddenException('You are not actively enrolled in this course');
      }
    }

    return lesson;
  }

  async updateLesson(id: string, dto: UpdateLessonDto) {
    const lesson = await this.prisma.lesson.findUnique({ where: { id } });
    if (!lesson) throw new NotFoundException('Lesson not found');

    return this.prisma.lesson.update({
      where: { id },
      data: {
        ...dto,
        objectivesJson: dto.objectives ? (dto.objectives as any) : undefined,
        topicsJson: dto.topics ? (dto.topics as any) : undefined,
        articleJson: dto.article ? (dto.article as any) : undefined,
        transcriptJson: dto.transcript ? (dto.transcript as any) : undefined,
      },
    });
  }

  async deleteLesson(id: string) {
    return this.prisma.lesson.delete({ where: { id } });
  }

  // Material Methods
  async createMaterial(dto: CreateMaterialDto) {
    return this.prisma.learningMaterial.create({
      data: {
        name: dto.name,
        format: dto.format,
        fileUrl: dto.fileUrl,
        fileSize: dto.fileSize,
        courseId: dto.courseId || null,
        lessonId: dto.lessonId || null,
      },
    });
  }
}
