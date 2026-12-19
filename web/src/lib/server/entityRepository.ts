import "server-only";
import { getDb } from "./db";
import type { SessionUser } from "@/lib/session";

export interface PlatformAdminRecord {
  email: string;
  fullName: string;
  phone: string;
  dateOfBirth: string;
  location: string;
  gender: string;
  bio: string;
  avatar: string | null;
  superAdmin: boolean;
  securityLevel: string;
  education: unknown[];
  skills: unknown[];
  interests: string[];
  socialLinks: unknown[];
  createdAt: string;
  updatedAt: string;
}

export interface HrAdminRecord {
  email: string;
  fullName: string;
  tenant: string;
  department: string;
  phone: string;
  dateOfBirth: string;
  location: string;
  gender: string;
  bio: string;
  avatar: string | null;
  employeeId?: string;
  education: unknown[];
  skills: unknown[];
  interests: string[];
  socialLinks: unknown[];
  createdAt: string;
  updatedAt: string;
}

export interface TrainerRecord {
  email: string;
  fullName: string;
  tenant: string | null;
  department: string;
  title: string;
  phone: string;
  dateOfBirth: string;
  location: string;
  gender: string;
  bio: string;
  avatar: string | null;
  specialization: string;
  rating: number;
  coursesCount: number;
  learnersCount: string;
  education: unknown[];
  skills: unknown[];
  interests: string[];
  socialLinks: unknown[];
  createdAt: string;
  updatedAt: string;
}

export interface LearnerRecord {
  email: string;
  fullName: string;
  tenant: string | null;
  department: string | null;
  phone: string;
  dateOfBirth: string;
  location: string;
  gender: string;
  bio: string;
  avatar: string | null;
  enrolledCourses: number;
  completedCourses: number;
  learningPoints: number;
  education: unknown[];
  skills: unknown[];
  interests: string[];
  socialLinks: unknown[];
  createdAt: string;
  updatedAt: string;
}

export interface CourseRecord {
  id: string;
  title: string;
  subtitle: string;
  summary: string;
  category: string;
  level: string;
  durationLabel: string;
  hours: number;
  enrolledLearners: number;
  rating: number;
  reviewsCount: number;
  instructorEmail: string | null;
  instructorName: string;
  tenant: string;
  cover: string;
  thumbnailFileId?: string;
  imageUrl?: string;
  promoVideo?: { name: string; size?: number; fileId?: string; url?: string };
  about: string;
  learn: string[];
  requirements: string[];
  modules: unknown[];
  resources: unknown[];
  recommended: boolean;
  status: string;
  createdAt: string;
  updatedAt: string;
}

function parseJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== "string") return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/** Check if caller is authorized to view a specific user's data */
export function canAccessUserEntity(caller: SessionUser, targetRole: string, targetTenant: string | null): boolean {
  if (caller.role === "platform_admin") return true;

  if (caller.role === "org_admin") {
    // Org Admin can view users within their organization
    if (targetRole === "platform_admin") return false;
    return !!caller.tenant && !!targetTenant && caller.tenant.toLowerCase() === targetTenant.toLowerCase();
  }

  if (caller.role === "trainer") {
    // Trainer can view fellow trainers and learners within their organization
    if (targetRole === "platform_admin") return false;
    if (targetRole === "org_admin") {
      return !!caller.tenant && !!targetTenant && caller.tenant.toLowerCase() === targetTenant.toLowerCase();
    }
    return !!caller.tenant && !!targetTenant && caller.tenant.toLowerCase() === targetTenant.toLowerCase();
  }

  if (caller.role === "learner") {
    // Learner can view trainers teaching their courses or peers in the same tenant
    if (targetRole === "platform_admin" || targetRole === "org_admin") return false;
    return !!caller.tenant && !!targetTenant && caller.tenant.toLowerCase() === targetTenant.toLowerCase();
  }

  return false;
}

/** Fetch Platform Admins from dedicated `platform_admins` table */
export function getPlatformAdmins(caller: SessionUser): PlatformAdminRecord[] {
  if (caller.role !== "platform_admin") return [];
  const db = getDb();
  const rows = db.prepare("SELECT * FROM platform_admins ORDER BY created_at ASC").all() as Record<string, unknown>[];
  return rows.map((r) => ({
    email: String(r.email),
    fullName: String(r.full_name),
    phone: String(r.phone || ""),
    dateOfBirth: String(r.date_of_birth || ""),
    location: String(r.location || ""),
    gender: String(r.gender || ""),
    bio: String(r.bio || ""),
    avatar: r.avatar ? String(r.avatar) : null,
    superAdmin: Number(r.super_admin) === 1,
    securityLevel: String(r.security_level || "Level 5 (Full Access)"),
    education: parseJson(r.education, []),
    skills: parseJson(r.skills, []),
    interests: parseJson(r.interests, []),
    socialLinks: parseJson(r.social_links, []),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }));
}

/** Fetch HR Admins from dedicated `hr_admins` table with permission scoping */
export function getHrAdmins(caller: SessionUser): HrAdminRecord[] {
  if (caller.role === "learner") return [];
  const db = getDb();
  let rows: Record<string, unknown>[];
  if (caller.role === "platform_admin") {
    rows = db.prepare("SELECT * FROM hr_admins ORDER BY tenant, full_name").all() as Record<string, unknown>[];
  } else {
    rows = db.prepare("SELECT * FROM hr_admins WHERE tenant = ? ORDER BY full_name").all(caller.tenant || "Acme Corp") as Record<string, unknown>[];
  }
  return rows.map((r) => ({
    email: String(r.email),
    fullName: String(r.full_name),
    tenant: String(r.tenant),
    department: String(r.department || "Human Resources"),
    phone: String(r.phone || ""),
    dateOfBirth: String(r.date_of_birth || ""),
    location: String(r.location || ""),
    gender: String(r.gender || ""),
    bio: String(r.bio || ""),
    avatar: r.avatar ? String(r.avatar) : null,
    employeeId: r.employee_id ? String(r.employee_id) : undefined,
    education: parseJson(r.education, []),
    skills: parseJson(r.skills, []),
    interests: parseJson(r.interests, []),
    socialLinks: parseJson(r.social_links, []),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }));
}

/** Fetch Trainers from dedicated `trainers` table with permission scoping */
export function getTrainers(caller: SessionUser): TrainerRecord[] {
  const db = getDb();
  let rows: Record<string, unknown>[];
  if (caller.role === "platform_admin") {
    rows = db.prepare("SELECT * FROM trainers ORDER BY full_name").all() as Record<string, unknown>[];
  } else {
    rows = db.prepare("SELECT * FROM trainers WHERE tenant = ? OR tenant IS NULL ORDER BY full_name").all(caller.tenant || "Acme Corp") as Record<string, unknown>[];
  }
  return rows.map((r) => ({
    email: String(r.email),
    fullName: String(r.full_name),
    tenant: r.tenant ? String(r.tenant) : null,
    department: String(r.department || "Training & Development"),
    title: String(r.title || "Lead Instructor"),
    phone: String(r.phone || ""),
    dateOfBirth: String(r.date_of_birth || ""),
    location: String(r.location || ""),
    gender: String(r.gender || ""),
    bio: String(r.bio || ""),
    avatar: r.avatar ? String(r.avatar) : null,
    specialization: String(r.specialization || "General"),
    rating: Number(r.rating || 4.8),
    coursesCount: Number(r.courses_count || 0),
    learnersCount: String(r.learners_count || "0"),
    education: parseJson(r.education, []),
    skills: parseJson(r.skills, []),
    interests: parseJson(r.interests, []),
    socialLinks: parseJson(r.social_links, []),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }));
}

/** Fetch Learners from dedicated `learners` table with permission scoping */
export function getLearners(caller: SessionUser): LearnerRecord[] {
  const db = getDb();
  let rows: Record<string, unknown>[];
  if (caller.role === "platform_admin") {
    rows = db.prepare("SELECT * FROM learners ORDER BY full_name").all() as Record<string, unknown>[];
  } else {
    rows = db.prepare("SELECT * FROM learners WHERE tenant = ? OR tenant IS NULL ORDER BY full_name").all(caller.tenant || "Acme Corp") as Record<string, unknown>[];
  }
  return rows.map((r) => ({
    email: String(r.email),
    fullName: String(r.full_name),
    tenant: r.tenant ? String(r.tenant) : null,
    department: r.department ? String(r.department) : null,
    phone: String(r.phone || ""),
    dateOfBirth: String(r.date_of_birth || ""),
    location: String(r.location || ""),
    gender: String(r.gender || ""),
    bio: String(r.bio || ""),
    avatar: r.avatar ? String(r.avatar) : null,
    enrolledCourses: Number(r.enrolled_courses || 0),
    completedCourses: Number(r.completed_courses || 0),
    learningPoints: Number(r.learning_points || 0),
    education: parseJson(r.education, []),
    skills: parseJson(r.skills, []),
    interests: parseJson(r.interests, []),
    socialLinks: parseJson(r.social_links, []),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }));
}

/** Fetch Courses from dedicated `courses` table with permission scoping */
export function getCourses(
  caller: SessionUser,
  filter?: { tenant?: string; category?: string; search?: string },
): CourseRecord[] {
  const db = getDb();
  let sql = "SELECT * FROM courses WHERE 1=1";
  const params: unknown[] = [];

  if (caller.role === "platform_admin") {
    if (filter?.tenant) {
      sql += " AND tenant = ?";
      params.push(filter.tenant);
    }
  } else if (caller.role === "org_admin") {
    sql += " AND (tenant = ? OR tenant = 'Acme Corp')";
    params.push(caller.tenant || "Acme Corp");
  } else if (caller.role === "trainer") {
    sql += " AND (tenant = ? OR instructor_email = ? OR instructor_name = ?)";
    params.push(caller.tenant || "Acme Corp", caller.email, caller.name);
  } else {
    // learner
    sql += " AND status = 'Published' AND (tenant = ? OR tenant = 'Acme Corp')";
    params.push(caller.tenant || "Acme Corp");
  }

  if (filter?.category) {
    sql += " AND category = ?";
    params.push(filter.category);
  }
  if (filter?.search) {
    sql += " AND (title LIKE ? OR summary LIKE ? OR instructor_name LIKE ?)";
    const term = `%${filter.search}%`;
    params.push(term, term, term);
  }

  sql += " ORDER BY rating DESC, title ASC";
  const rows = db.prepare(sql).all(...params) as Record<string, unknown>[];

  return rows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    subtitle: String(r.subtitle || ""),
    summary: String(r.summary || ""),
    category: String(r.category || "General"),
    level: String(r.level || "Beginner"),
    durationLabel: String(r.duration_label || "6 Hours"),
    hours: Number(r.hours || 6),
    enrolledLearners: Number(r.enrolled_learners || 0),
    rating: Number(r.rating || 4.8),
    reviewsCount: Number(r.reviews_count || 0),
    instructorEmail: r.instructor_email ? String(r.instructor_email) : null,
    instructorName: String(r.instructor_name || ""),
    tenant: String(r.tenant || "Acme Corp"),
    cover: String(r.cover || "webdev"),
    thumbnailFileId: r.thumbnail_file_id ? String(r.thumbnail_file_id) : undefined,
    imageUrl: r.thumbnail_file_id ? `/api/trainer/files/${encodeURIComponent(String(r.thumbnail_file_id))}?inline=1` : undefined,
    promoVideo: r.promo_video ? parseJson(r.promo_video, undefined) : undefined,
    about: String(r.about || ""),
    learn: parseJson(r.learn, []),
    requirements: parseJson(r.requirements, []),
    modules: parseJson(r.modules, []),
    resources: parseJson(r.resources, []),
    recommended: Number(r.recommended) === 1,
    status: String(r.status || "Published"),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }));
}

/** Fetch single Course from dedicated `courses` table */
export function getCourseById(caller: SessionUser, courseId: string): CourseRecord | null {
  const db = getDb();
  const row = db.prepare("SELECT * FROM courses WHERE id = ?").get(courseId) as Record<string, unknown> | undefined;
  if (!row) return null;

  const tenant = String(row.tenant || "Acme Corp");
  if (caller.role !== "platform_admin") {
    if (caller.tenant && caller.tenant.toLowerCase() !== tenant.toLowerCase() && tenant !== "Acme Corp") {
      return null;
    }
  }

  return {
    id: String(row.id),
    title: String(row.title),
    subtitle: String(row.subtitle || ""),
    summary: String(row.summary || ""),
    category: String(row.category || "General"),
    level: String(row.level || "Beginner"),
    durationLabel: String(row.duration_label || "6 Hours"),
    hours: Number(row.hours || 6),
    enrolledLearners: Number(row.enrolled_learners || 0),
    rating: Number(row.rating || 4.8),
    reviewsCount: Number(row.reviews_count || 0),
    instructorEmail: row.instructor_email ? String(row.instructor_email) : null,
    instructorName: String(row.instructor_name || ""),
    tenant,
    cover: String(row.cover || "webdev"),
    thumbnailFileId: row.thumbnail_file_id ? String(row.thumbnail_file_id) : undefined,
    imageUrl: row.thumbnail_file_id ? `/api/trainer/files/${encodeURIComponent(String(row.thumbnail_file_id))}?inline=1` : undefined,
    promoVideo: row.promo_video ? parseJson(row.promo_video, undefined) : undefined,
    about: String(row.about || ""),
    learn: parseJson(row.learn, []),
    requirements: parseJson(row.requirements, []),
    modules: parseJson(row.modules, []),
    resources: parseJson(row.resources, []),
    recommended: Number(row.recommended) === 1,
    status: String(row.status || "Published"),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

/** Save or update Course in dedicated `courses` table */
export function saveCourse(caller: SessionUser, course: Partial<CourseRecord> & { id: string; title: string }): CourseRecord {
  if (caller.role === "learner") {
    throw new Error("Learners cannot modify or create courses.");
  }

  const db = getDb();
  const existing = db.prepare("SELECT * FROM courses WHERE id = ?").get(course.id) as Record<string, unknown> | undefined;
  const tenant = course.tenant || (existing ? String(existing.tenant) : caller.tenant || "Acme Corp");

  if (caller.role === "org_admin" && caller.tenant && caller.tenant !== tenant) {
    throw new Error("Cannot modify course outside your organization.");
  }

  db.prepare(`
    INSERT INTO courses
    (id, title, subtitle, summary, category, level, duration_label, hours, enrolled_learners, rating, reviews_count, instructor_email, instructor_name, tenant, cover, about, learn, requirements, modules, resources, recommended, status, thumbnail_file_id, promo_video, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      subtitle = excluded.subtitle,
      summary = excluded.summary,
      category = excluded.category,
      level = excluded.level,
      duration_label = excluded.duration_label,
      hours = excluded.hours,
      instructor_email = excluded.instructor_email,
      instructor_name = excluded.instructor_name,
      tenant = excluded.tenant,
      cover = excluded.cover,
      about = excluded.about,
      learn = excluded.learn,
      requirements = excluded.requirements,
      modules = excluded.modules,
      resources = excluded.resources,
      recommended = excluded.recommended,
      status = excluded.status,
      thumbnail_file_id = excluded.thumbnail_file_id,
      promo_video = excluded.promo_video,
      updated_at = datetime('now')
  `).run(
    course.id,
    course.title,
    course.subtitle || (existing ? String(existing.subtitle) : ""),
    course.summary || (existing ? String(existing.summary) : ""),
    course.category || (existing ? String(existing.category) : "General"),
    course.level || (existing ? String(existing.level) : "Beginner"),
    course.durationLabel || (existing ? String(existing.duration_label) : "6 Hours"),
    course.hours ?? (existing ? Number(existing.hours) : 6),
    course.enrolledLearners ?? (existing ? Number(existing.enrolled_learners) : 0),
    course.rating ?? (existing ? Number(existing.rating) : 4.8),
    course.reviewsCount ?? (existing ? Number(existing.reviews_count) : 0),
    course.instructorEmail ?? (existing ? (existing.instructor_email ? String(existing.instructor_email) : null) : caller.role === "trainer" ? caller.email : null),
    course.instructorName ?? (existing ? String(existing.instructor_name) : caller.name),
    tenant,
    course.cover || (existing ? String(existing.cover) : "webdev"),
    course.about || (existing ? String(existing.about) : ""),
    JSON.stringify(course.learn || (existing ? parseJson(existing.learn, []) : [])),
    JSON.stringify(course.requirements || (existing ? parseJson(existing.requirements, []) : [])),
    JSON.stringify(course.modules || (existing ? parseJson(existing.modules, []) : [])),
    JSON.stringify(course.resources || (existing ? parseJson(existing.resources, []) : [])),
    course.recommended ? 1 : (existing && Number(existing.recommended) === 1 ? 1 : 0),
    course.status || (existing ? String(existing.status) : "Published"),
    course.thumbnailFileId ?? (existing?.thumbnail_file_id ? String(existing.thumbnail_file_id) : null),
    course.promoVideo ? JSON.stringify(course.promoVideo) : (existing?.promo_video ? String(existing.promo_video) : null)
  );

  return getCourseById(caller, course.id)!;
}
