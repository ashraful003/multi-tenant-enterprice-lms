import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { PlatformPrismaService } from '../../database/tenant-db';

@Injectable()
export class TrainersService {
  constructor(private prisma: PrismaService,
    private platform: PlatformPrismaService,) {}

  async getStudioDashboard(trainerId: string) {
    const courses = await this.platform.course.findMany({
      where: { instructorId: trainerId },
      include: {
        _count: {
          select: {
            enrollments: true,
            modules: true,
          },
        },
      },
    });

    const totalCourses = courses.length;
    const totalLearners = courses.reduce((acc, c) => acc + c._count.enrollments, 0);

    // Submissions awaiting grading
    const pendingSubmissionsCount = await this.prisma.assignmentSubmission.count({
      where: {
        status: 'SUBMITTED',
        assessment: { course: { instructorId: trainerId } },
      },
    });

    const pendingSubmissions = await this.prisma.assignmentSubmission.findMany({
      where: {
        status: 'SUBMITTED',
        assessment: { course: { instructorId: trainerId } },
      },
      take: 10,
      orderBy: { submittedAt: 'desc' },
      include: {
        user: { select: { fullName: true, email: true, avatarUrl: true } },
        assessment: { select: { title: true, totalPoints: true, course: { select: { title: true } } } },
      },
    });

    return {
      totalCourses,
      totalLearners,
      pendingSubmissionsCount,
      rating: 4.8,
      courses,
      pendingSubmissions,
    };
  }

  async getTrainerCourses(trainerId: string) {
    return this.platform.course.findMany({
      where: { instructorId: trainerId },
      include: {
        category: true,
        _count: { select: { enrollments: true, modules: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async listAllTrainers() {
    const trainers = await this.prisma.user.findMany({
      where: {
        userRoles: {
          some: {
            role: { name: 'trainer' },
          },
        },
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        avatarUrl: true,
        bio: true,
        memberships: {
          select: {
            organization: {
              select: { id: true, name: true, slug: true },
            },
          },
        },
        _count: {
          select: {
            instructorCourses: true,
          },
        },
      },
      orderBy: { fullName: 'asc' },
    });

    return trainers.map((t) => ({
      id: t.id,
      fullName: t.fullName,
      email: t.email,
      phone: t.phone,
      avatarUrl: t.avatarUrl,
      bio: t.bio,
      organization: t.memberships[0]?.organization || null,
      courseCount: t._count.instructorCourses,
      _count: t._count,
    }));
  }
}
