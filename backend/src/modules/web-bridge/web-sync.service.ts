import { Injectable, NotFoundException } from '@nestjs/common';
import { CompletionSource, NotificationCategory, Prisma, User, UserRecord } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { TenantDb } from '../../database/tenant-db';
import { isUuid } from '../../common/utils/uuid';
import { visibleTo } from '../notifications/notifications.service';
import { UserDataService } from '../user-data/user-data.service';
import { SharedChangeDto, SharedSyncDto } from './web-sync.dto';

/** A course both the website and the phone app know: `ref` is the website's id, `slug` the phone's. */
interface SharedCourse {
  ref: string;
  slug: string;
  title: string;
  subtitle: string;
  instructor: string;
  hours: number;
  /** lesson number -> lesson id, for the live version */
  byNumber: Map<string, string>;
  byId: Map<string, string>;
  /** lesson id -> how long it is */
  seconds: Map<string, number>;
}

type Data = Record<string, any>;
interface Write {
  collection: string;
  id: string;
  data: Data;
  deleted?: boolean;
}

type ProfileFields = NonNullable<SharedChangeDto['profile']>;
type SettingsFields = NonNullable<SharedChangeDto['settings']>;
type Notice = NonNullable<SharedChangeDto['notice']>;

const NOTICE_CATEGORY: Record<string, NotificationCategory> = {
  courses: 'COURSE',
  assignments: 'ASSIGNMENT',
  exams: 'QUIZ',
};

/**
 * One person's profile, course progress, bookmarks, settings and notifications, shared by the website and
 * the phone app. The phone keeps them as user_records (and reads the user row and the notifications table);
 * this translates the website's view to and from that, so there is one copy, in PostgreSQL.
 */
@Injectable()
export class WebSyncService {
  constructor(
    private prisma: PrismaService,
    private db: TenantDb,
    private records: UserDataService,
  ) {}

  private async person(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: {
        userRoles: { include: { role: true } },
        memberships: { orderBy: { joinedAt: 'asc' } },
      },
    });
    if (!user) throw new NotFoundException({ code: 'ACCOUNT_NOT_FOUND', message: 'No account for this email' });
    const role = user.isSuperAdmin
      ? 'platform_admin'
      : (user.memberships[0]?.role ?? user.userRoles[0]?.role?.name ?? 'learner');
    return { user, role, orgId: user.memberships[0]?.organizationId ?? null };
  }

  /** Courses that came from the website's catalogue: they carry its id in externalRef. */
  private async courses(): Promise<SharedCourse[]> {
    const rows = await this.prisma.course.findMany({
      where: { externalRef: { not: null } },
      select: {
        externalRef: true,
        slug: true,
        title: true,
        subtitle: true,
        hours: true,
        instructorName: true,
        instructor: { select: { fullName: true } },
        version: true,
        modules: {
          orderBy: { moduleNumber: 'asc' },
          select: {
            courseVersion: true,
            lessons: { orderBy: { position: 'asc' }, select: { id: true, lessonNumber: true, durationMinutes: true } },
          },
        },
      },
    });
    return rows.map((course) => {
      const lessons = course.modules.filter((m) => m.courseVersion === course.version).flatMap((m) => m.lessons);
      return {
        ref: course.externalRef!,
        slug: course.slug,
        title: course.title,
        subtitle: course.subtitle ?? '',
        instructor: course.instructorName || course.instructor?.fullName || '',
        hours: course.hours,
        byNumber: new Map(lessons.map((l) => [l.lessonNumber, l.id])),
        byId: new Map(lessons.map((l) => [l.id, l.lessonNumber])),
        seconds: new Map(lessons.map((l) => [l.id, l.durationMinutes * 60])),
      };
    });
  }

  private async stored(userId: string) {
    const rows = await this.db.asUser(userId, (tx) =>
      tx.userRecord.findMany({
        where: { userId, collection: { in: ['progress', 'bookmark', 'settings', 'photo', 'notification', 'certificate', 'activity'] } },
      }),
    );
    return new Map<string, UserRecord>(rows.map((r) => [`${r.collection}/${r.recordId}`, r]));
  }

  private async write(userId: string, writes: Write[]) {
    const at = new Date().toISOString();
    for (let i = 0; i < writes.length; i += 100) {
      await this.records.put(userId, {
        records: writes.slice(i, i + 100).map((w) => ({ ...w, deleted: w.deleted ?? false, at })),
      });
    }
  }

  private live(record?: UserRecord): Data | null {
    return record && !record.deleted ? (record.data as Data) : null;
  }

  /** Total learning time as the phone app counts it: the length of the lessons finished. */
  private studied(course: SharedCourse, done: Iterable<string>) {
    let total = 0;
    for (const id of done) total += course.seconds.get(id) ?? 0;
    return total;
  }

  /** Time learned today on the website, added to the day the phone app's weekly chart reads. */
  private activity(current: Data | null, seconds: number): Write {
    const now = new Date();
    const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
    return { collection: 'activity', id: day, data: { seconds: (current?.seconds ?? 0) + seconds } };
  }

  /** A progress record in the shape the phone app reads, with lessons added or taken away. */
  private progress(course: SharedCourse, current: Data | null, add: string[], remove: string[] = []): Data {
    const now = new Date().toISOString();
    const done = new Set<string>(current?.completedLessonIds ?? []);
    add.forEach((id) => done.add(id));
    remove.forEach((id) => done.delete(id));
    const all = course.byId.size > 0 && [...course.byId.keys()].every((id) => done.has(id));
    const studied = this.studied(course, done);
    return {
      quizScores: {},
      enrolledAt: now,
      ...current,
      learningSeconds: remove.length ? studied : Math.max(current?.learningSeconds ?? 0, studied),
      totalLessons: course.byId.size,
      completedLessonIds: [...done],
      lastLessonId: add[add.length - 1] ?? current?.lastLessonId ?? null,
      lastAccessedAt: now,
      completedAt: all ? (current?.completedAt ?? now) : null,
    };
  }

  private lessonIds(course: SharedCourse, numbers: string[]) {
    return numbers.map((n) => course.byNumber.get(n)).filter((id): id is string => !!id);
  }

  private settingsData(current: Data | null, change: SettingsFields): Data {
    const data: Data = { ...current };
    if (change.theme) data.theme = change.theme;
    if (change.language) data.language = change.language;
    if (change.emailNotifications !== undefined) {
      data.learning = { ...(current?.learning ?? {}), emailNotifications: change.emailNotifications };
    }
    return data;
  }

  private async keepNotice(userId: string, notice: Notice) {
    const known = await this.prisma.notification.findFirst({
      where: { targetUserId: userId, metadataJson: { path: ['webRef'], equals: notice.webRef } },
      select: { id: true },
    });
    if (known) return;
    const created = await this.prisma.notification.create({
      data: {
        title: notice.title,
        body: notice.body,
        category: NOTICE_CATEGORY[notice.category ?? ''] ?? 'SYSTEM',
        topic: notice.category ?? 'general',
        actionUrl: notice.href,
        targetUserId: userId,
        metadataJson: { webRef: notice.webRef },
        ...(notice.at ? { createdAt: new Date(notice.at) } : {}),
      },
    });
    if (notice.read) await this.setState(userId, created.id, { read: true });
  }

  private async setState(userId: string, notificationId: string, change: { read?: boolean; deleted?: boolean }) {
    const data: Prisma.UserNotificationStateUncheckedUpdateInput = {
      ...(change.read !== undefined ? { isRead: change.read, readAt: change.read ? new Date() : null } : {}),
      ...(change.deleted !== undefined ? { isDeleted: change.deleted } : {}),
    };
    await this.prisma.userNotificationState.upsert({
      where: { userId_notificationId: { userId, notificationId } },
      update: data,
      create: { userId, notificationId, isRead: change.read ?? false, isDeleted: change.deleted ?? false },
    });
  }

  /** Profile fields the website holds fill only what is still empty here. */
  private emptyFields(user: User, mine: ProfileFields) {
    const fill: ProfileFields = {};
    for (const key of ['phone', 'location', 'bio', 'dateOfBirth', 'gender'] as const) {
      if (mine[key] && !user[key]) fill[key] = mine[key];
    }
    return fill;
  }

  /**
   * A finished course has one certificate, in the list both sides show. The phone app makes its own when the last
   * lesson is finished there; this makes it for a course finished on the website.
   */
  private async certify(user: User, courses: SharedCourse[]) {
    const have = await this.stored(user.id);
    const certified = new Set([...have.values()].filter((r) => r.collection === 'certificate' && !r.deleted).map((r) => (r.data as Data).courseId));
    const writes: Write[] = [];
    for (const course of courses) {
      const progress = this.live(have.get(`progress/${course.slug}`));
      if (!progress || certified.has(course.slug) || !course.byId.size) continue;
      const done = new Set<string>(progress.completedLessonIds ?? []);
      if (![...course.byId.keys()].every((id) => done.has(id))) continue;

      const issuedAt = new Date(progress.completedAt ?? Date.now());
      const initials = course.title.split(/[\s&]+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
      writes.push({
        collection: 'certificate',
        id: `cert-web-${course.slug}`.slice(0, 120),
        data: {
          courseId: course.slug,
          courseTitle: course.title,
          courseSubtitle: course.subtitle,
          recipientName: user.fullName,
          instructor: course.instructor,
          credentialId: `PR-${initials}-${issuedAt.getFullYear()}-${String(issuedAt.getTime() % 10000).padStart(4, '0')}`,
          issuedAt: issuedAt.toISOString(),
          durationMinutes: Math.round(course.hours * 60),
          score: null,
          downloadedAt: null,
          sharedAt: null,
        },
      });
    }
    await this.write(user.id, writes);
  }

  /** Takes what only the website has, then answers with everything both sides share. */
  async sync(dto: SharedSyncDto) {
    const { user, role, orgId } = await this.person(dto.email);
    const courses = await this.courses();
    const byRef = new Map(courses.map((c) => [c.ref, c]));
    const have = await this.stored(user.id);
    const writes: Write[] = [];

    for (const mine of dto.courses) {
      const course = byRef.get(mine.ref);
      if (!course) continue;
      const current = this.live(have.get(`progress/${course.slug}`));
      const done = new Set<string>(current?.completedLessonIds ?? []);
      const fresh = this.lessonIds(course, mine.lessons).filter((id) => !done.has(id));
      if (fresh.length || (!current && mine.enrolled)) {
        writes.push({ collection: 'progress', id: course.slug, data: this.progress(course, current, fresh) });
      } else if (current && (current.learningSeconds ?? 0) < this.studied(course, done)) {
        // only the time is missing: leave when it was last opened alone
        writes.push({ collection: 'progress', id: course.slug, data: { ...current, learningSeconds: this.studied(course, done) } });
      }
    }

    if (dto.first && dto.knownUserId !== user.id) {
      const { profile, settings, bookmarks, photo } = dto.first;
      if (profile) {
        const fill = this.emptyFields(user, profile);
        if (Object.keys(fill).length) await this.prisma.user.update({ where: { id: user.id }, data: fill });
      }
      for (const ref of bookmarks ?? []) {
        const course = byRef.get(ref);
        if (course && !have.has(`bookmark/${course.slug}`)) {
          writes.push({ collection: 'bookmark', id: course.slug, data: { createdAt: new Date().toISOString() } });
        }
      }
      if (settings && Object.keys(settings).length && !have.has('settings/app')) {
        writes.push({ collection: 'settings', id: 'app', data: this.settingsData(null, settings) });
      }
      if (photo && !have.has('photo/me')) writes.push({ collection: 'photo', id: 'me', data: { base64: photo } });
    }

    await this.write(user.id, writes);
    for (const notice of dto.notices) await this.keepNotice(user.id, notice);
    await this.certify(user, courses);
    return this.state(user.id, role, orgId, courses);
  }

  private async state(userId: string, role: string, orgId: string | null, courses: SharedCourse[]) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const have = await this.stored(userId);
    const bySlug = new Map(courses.map((c) => [c.slug, c]));
    const progress: { ref: string; lessons: string[] }[] = [];
    const bookmarks: { ref: string; on: boolean }[] = [];
    const appNotices: Data[] = [];
    const certificates: Data[] = [];

    for (const record of have.values()) {
      const course = bySlug.get(record.recordId);
      if (record.collection === 'certificate' && !record.deleted) {
        const data = record.data as Data;
        certificates.push({
          id: record.recordId,
          ref: bySlug.get(data.courseId)?.ref ?? '',
          title: data.courseTitle ?? '',
          instructor: data.instructor ?? '',
          credentialId: data.credentialId ?? record.recordId,
          issuedAt: data.issuedAt ?? record.clientAt.toISOString(),
        });
      }
      if (record.collection === 'progress' && course && !record.deleted) {
        const ids: string[] = (record.data as Data).completedLessonIds ?? [];
        progress.push({
          ref: course.ref,
          lessons: ids.map((id) => course.byId.get(id)).filter((n): n is string => !!n),
        });
      }
      if (record.collection === 'bookmark' && course) bookmarks.push({ ref: course.ref, on: !record.deleted });
      if (record.collection === 'notification') {
        const data = record.data as Data;
        appNotices.push({
          id: record.recordId,
          kind: 'app',
          webRef: '',
          title: data.title ?? '',
          body: data.message ?? '',
          href: '',
          category: '',
          read: data.isRead === true,
          deleted: record.deleted,
          createdAt: data.createdAt ?? record.clientAt.toISOString(),
        });
      }
    }

    const server = await this.prisma.notification.findMany({
      where: visibleTo(userId, role, orgId),
      include: { userStates: { where: { userId } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    const notifications = [
      ...server.map((n) => ({
        id: n.id,
        kind: 'server',
        webRef: String((n.metadataJson as Data | null)?.webRef ?? ''),
        title: n.title,
        body: n.body,
        href: n.actionUrl ?? '',
        category: n.category as string,
        read: n.userStates[0]?.isRead ?? false,
        deleted: n.userStates[0]?.isDeleted ?? false,
        createdAt: n.createdAt.toISOString(),
      })),
      ...appNotices,
    ];

    const settings = this.live(have.get('settings/app'));
    const photo = have.get('photo/me');
    return {
      userId,
      profile: {
        fullName: user.fullName,
        phone: user.phone ?? '',
        location: user.location ?? '',
        bio: user.bio ?? '',
        dateOfBirth: user.dateOfBirth ?? '',
        gender: user.gender ?? '',
      },
      photo: photo ? { base64: photo.deleted ? null : (((photo.data as Data).base64 as string) ?? null) } : null,
      settings: settings
        ? {
            theme: settings.theme ?? null,
            language: settings.language ?? null,
            emailNotifications: settings.learning?.emailNotifications ?? null,
          }
        : null,
      courses: progress,
      certificates: certificates.sort((a, b) => String(b.issuedAt).localeCompare(String(a.issuedAt))),
      bookmarks,
      notifications,
    };
  }

  /** One change made on the website, applied to what the phone app reads. */
  async change(dto: SharedChangeDto) {
    const { user, role, orgId } = await this.person(dto.email);
    const have = await this.stored(user.id);
    const writes: Write[] = [];
    const needsCourses = dto.completed || dto.uncompleted || dto.enrolled || dto.bookmark;
    const byRef = new Map(needsCourses ? (await this.courses()).map((c) => [c.ref, c]) : []);

    for (const [change, adding] of [
      [dto.completed, true],
      [dto.uncompleted, false],
    ] as const) {
      const course = change && byRef.get(change.ref);
      if (!change || !course) continue;
      const current = this.live(have.get(`progress/${course.slug}`));
      if (!adding && !current) continue;
      const ids = this.lessonIds(course, change.lessons);
      if (adding) {
        const before = new Set<string>(current?.completedLessonIds ?? []);
        const seconds = this.studied(course, ids.filter((id) => !before.has(id)));
        const today = this.activity(null, 0).id;
        if (seconds) writes.push(this.activity(this.live(have.get(`activity/${today}`)), seconds));
      }
      writes.push({
        collection: 'progress',
        id: course.slug,
        data: adding ? this.progress(course, current, ids) : this.progress(course, current, [], ids),
      });
    }

    const enrolled = dto.enrolled && byRef.get(dto.enrolled.ref);
    if (enrolled && !this.live(have.get(`progress/${enrolled.slug}`))) {
      writes.push({ collection: 'progress', id: enrolled.slug, data: this.progress(enrolled, null, []) });
    }

    const marked = dto.bookmark && byRef.get(dto.bookmark.ref);
    if (dto.bookmark && marked) {
      writes.push({
        collection: 'bookmark',
        id: marked.slug,
        data: { createdAt: new Date().toISOString() },
        deleted: !dto.bookmark.on,
      });
    }

    if (dto.settings && Object.keys(dto.settings).length) {
      const current = this.live(have.get('settings/app'));
      writes.push({ collection: 'settings', id: 'app', data: this.settingsData(current, dto.settings) });
    }
    if (dto.photo !== undefined) {
      writes.push({ collection: 'photo', id: 'me', data: dto.photo ? { base64: dto.photo } : {}, deleted: !dto.photo });
    }
    if (dto.profile && Object.keys(dto.profile).length) {
      await this.prisma.user.update({ where: { id: user.id }, data: dto.profile });
    }

    // completed in the phone app: the website's learning records have to know, or it would drop them again
    for (const { courseRef, moduleRef, lessonRef } of dto.records ?? []) {
      const where = { userId_courseRef_lessonRef: { userId: user.id, courseRef, lessonRef } };
      const done = { completedAt: new Date(), completedVia: CompletionSource.IMPORTED };
      const record = await this.prisma.learnerLessonRecord.findUnique({ where });
      if (record?.completedAt) continue;
      await this.prisma.learnerLessonRecord.upsert({
        where,
        create: { userId: user.id, courseRef, moduleRef, lessonRef, ...done },
        update: done,
      });
    }

    if (dto.notification) {
      const { id, kind, read, deleted } = dto.notification;
      if (kind === 'app') {
        const record = have.get(`notification/${id}`);
        if (record) {
          const data = record.data as Data;
          writes.push({
            collection: 'notification',
            id,
            data: read === undefined ? data : { ...data, isRead: read },
            deleted: deleted ?? record.deleted,
          });
        }
      } else if (isUuid(id) && (await this.prisma.notification.findFirst({ where: { AND: [{ id }, visibleTo(user.id, role, orgId)] } }))) {
        await this.setState(user.id, id, { read, deleted });
      }
    }
    if (dto.notice) await this.keepNotice(user.id, dto.notice);

    await this.write(user.id, writes);
    if (dto.completed) await this.certify(user, [...byRef.values()]);
    return { saved: true };
  }
}
