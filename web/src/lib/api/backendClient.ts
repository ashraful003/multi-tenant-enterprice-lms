/**
 * PROSHIKHON LMS - Backend API Client
 * Centralized client connecting the Next.js frontend to the NestJS backend API.
 */

const BACKEND_BASE_URL =
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  "http://localhost:4000/api/v1";

export interface BackendCourse {
  id: string;
  title: string;
  subtitle?: string;
  slug: string;
  summary?: string;
  about?: string;
  level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "ALL_LEVELS";
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  hours: number;
  durationLabel?: string;
  rating: number;
  reviewsCount: number;
  enrolledLearners: number;
  coverArt?: string;
  thumbnailUrl?: string;
  category?: {
    id: string;
    name: string;
    slug: string;
    icon?: string;
  };
  instructor?: {
    id: string;
    fullName: string;
    bio?: string;
    avatar?: string;
  };
  learnObjectives?: string[];
  requirements?: string[];
  modules?: BackendModule[];
}

export interface BackendModule {
  id: string;
  moduleNumber: number;
  title: string;
  subtitle?: string;
  estimatedHours?: number;
  art?: string;
  lessons?: BackendLesson[];
}

export interface BackendLesson {
  id: string;
  lessonNumber: string;
  title: string;
  subtitle?: string;
  kind: "VIDEO" | "AUDIO" | "READING" | "QUIZ" | "ASSIGNMENT";
  durationMinutes: number;
  durationLabel?: string;
  videoUrl?: string;
  about?: string;
}

export interface BackendCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
}

export async function fetchFromBackend<T>(
  endpoint: string,
  options?: RequestInit,
): Promise<{ success: boolean; data?: T; error?: string }> {
  const url = `${BACKEND_BASE_URL.replace(/\/$/, "")}/${endpoint.replace(/^\//, "")}`;
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(options?.headers || {}),
      },
      next: { revalidate: 60 },
    });

    if (!res.ok) {
      return {
        success: false,
        error: `Backend returned ${res.status}: ${res.statusText}`,
      };
    }

    const json = await res.json();
    // NestJS TransformResponseInterceptor wraps response in { success: true, data: ... }
    const data = json?.data !== undefined ? json.data : json;
    return { success: true, data: data as T };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: message };
  }
}

/**
 * Fetch all published courses from the NestJS backend
 */
export async function getBackendCourses(params?: {
  search?: string;
  category?: string;
  level?: string;
}): Promise<BackendCourse[]> {
  const query = new URLSearchParams();
  if (params?.search) query.set("search", params.search);
  if (params?.category) query.set("category", params.category);
  if (params?.level) query.set("level", params.level);

  const qs = query.toString();
  const endpoint = `courses${qs ? `?${qs}` : ""}`;
  const res = await fetchFromBackend<{ courses: BackendCourse[] } | BackendCourse[]>(endpoint);

  if (res.success && res.data) {
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray((res.data as any).courses)) return (res.data as any).courses;
  }
  return [];
}

/**
 * Fetch course details by ID or slug from the NestJS backend
 */
export async function getBackendCourseById(id: string): Promise<BackendCourse | null> {
  const res = await fetchFromBackend<BackendCourse>(`courses/${encodeURIComponent(id)}`);
  return res.success && res.data ? res.data : null;
}

/**
 * Fetch categories from backend
 */
export async function getBackendCategories(): Promise<BackendCategory[]> {
  const res = await fetchFromBackend<BackendCategory[]>("courses/categories");
  return res.success && Array.isArray(res.data) ? res.data : [];
}
