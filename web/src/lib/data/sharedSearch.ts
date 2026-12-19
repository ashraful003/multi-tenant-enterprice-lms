import type { Role } from "@/lib/session";
import { learnerSearchCatalog } from "./learnerSearchCatalog";

export type SearchResultType =
  | "Course"
  | "Lesson"
  | "Assignment"
  | "Exam"
  | "Instructor"
  | "Certificate"
  | "Article"
  | "Discussion"
  | "Question Bank"
  | "Cohort"
  | "Employee"
  | "Department"
  | "Training Record"
  | "Report"
  | "Organization"
  | "Tenant"
  | "Infrastructure";

export interface SearchResult {
  id: string;
  type: SearchResultType;
  title: string;
  description: string;
  meta: string[];
  category: string;
  level?: "Beginner" | "Intermediate" | "Advanced";
  due?: string;
  cta: string;
  href: string;
  details?: SearchDetail[];
  thumb?: SearchThumb;
  durationHours?: number;
}

export type SearchThumb = "neural" | "chart" | "book" | "play" | "python" | "document" | "person" | "certificate";

export interface SearchDetail {
  icon: "author" | "clock" | "level" | "levelBox" | "star" | "calendar" | "points" | "courses" | "learners";
  text: string;
  tone?: "danger";
}

export interface SearchScope {
  types: SearchResultType[];
  scopeNote: string;
  suggestedQuery: string;
  results: SearchResult[];
}

export const searchScopes: Record<Role, SearchScope> = {
  learner: {
    types: ["Course", "Lesson", "Assignment", "Instructor", "Certificate", "Article"],
    scopeNote: "Showing only content you're enrolled in or allowed to access at Acme Corp.",
    suggestedQuery: "machine learning",
    results: learnerSearchCatalog,
  },
  trainer: {
    types: ["Course", "Lesson", "Question Bank", "Assignment", "Cohort"],
    scopeNote: "Showing only courses you own or are assigned to, and their learners.",
    suggestedQuery: "machine learning",
    results: [
      { id: "c1", type: "Course", title: "Introduction to Machine Learning", description: "Published · 18 lessons · 1,240 enrolled learners.", meta: ["Owner", "Published", "★ 4.8"], category: "Data Science", level: "Beginner", cta: "Manage Course", href: "/studio/courses" },
      { id: "c2", type: "Course", title: "Deep Learning Fundamentals", description: "Pending approval by Org Admin · 22 lessons.", meta: ["Owner", "In review"], category: "Artificial Intelligence", level: "Intermediate", cta: "Manage Course", href: "/studio/courses" },
      { id: "s1", type: "Lesson", title: "Lecture 05: Feature Engineering", description: "Video lesson · transcoded 1080p/720p/480p · 41:20.", meta: ["Video", "41 minutes"], category: "Data Science", level: "Intermediate", cta: "Edit Lesson", href: "/studio/courses" },
      { id: "q1", type: "Question Bank", title: "Machine Learning Basics — Question Bank", description: "64 questions (48 MCQ, 16 descriptive) used by 3 exams.", meta: ["64 questions", "3 exams"], category: "Data Science", cta: "Open Bank", href: "/studio/assessments" },
      { id: "a1", type: "Assignment", title: "Data Preprocessing Assignment", description: "14 submissions · 6 awaiting grading.", meta: ["100 points"], due: "Due Sep 23, 2026", category: "Data Science", level: "Intermediate", cta: "Grade", href: "/studio/assignments" },
      { id: "h1", type: "Cohort", title: "Cohort ML-Sep-26", description: "42 learners from Engineering and Analytics · Introduction to Machine Learning.", meta: ["42 learners", "Avg progress 38%"], category: "Data Science", cta: "View Cohort", href: "/studio/learners" },
    ],
  },
  org_admin: {
    types: ["Employee", "Department", "Course", "Training Record", "Report"],
    scopeNote: "Showing Acme Corp records only — other organizations are never searchable.",
    suggestedQuery: "machine learning",
    results: [
      { id: "m1", type: "Employee", title: "Niloy Debnath", description: "Engineering · Learner · enrolled in Introduction to Machine Learning (5%).", meta: ["ACM-EMP-2041", "Active"], category: "Engineering", cta: "View Employee", href: "/employees" },
      { id: "m2", type: "Employee", title: "Sadia Khan", description: "Engineering Manager · completed Machine Learning for Managers.", meta: ["ACM-EMP-1180", "Active"], category: "Engineering", cta: "View Employee", href: "/employees" },
      { id: "p1", type: "Department", title: "Engineering", description: "214 employees · 87% training completion · 3 active learning plans.", meta: ["214 employees"], category: "Engineering", cta: "View Department", href: "/departments" },
      { id: "c1", type: "Course", title: "Introduction to Machine Learning", description: "Published by Dr. Ahmad Rahman · 312 Acme employees enrolled.", meta: ["312 enrolled", "★ 4.8"], category: "Data Science", level: "Beginner", cta: "View Course", href: "/courses" },
      { id: "t1", type: "Training Record", title: "Machine Learning Fundamentals — Q3 cohort", description: "Completion 64% · 18 certificates issued · ends Sep 30, 2026.", meta: ["64% complete"], category: "Data Science", cta: "View Record", href: "/enrollments" },
      { id: "r1", type: "Report", title: "Machine Learning Upskilling — Monthly Report", description: "Enrollment, completion and assessment scores for the ML upskilling program.", meta: ["PDF", "Updated Sep 01, 2026"], category: "Reports", cta: "Open Report", href: "/reports" },
    ],
  },
  platform_admin: {
    types: ["Organization", "Tenant", "Infrastructure"],
    scopeNote: "Platform-level index: organizations, tenant metadata and infrastructure — not tenants' internal learner data.",
    suggestedQuery: "acme",
    results: [
      { id: "o1", type: "Organization", title: "Acme Corp", description: "Enterprise plan · 860 seats · 91% utilization · renews Jan 2027.", meta: ["Enterprise", "Active"], category: "Manufacturing", cta: "View Organization", href: "/platform-admin/organizations" },
      { id: "o2", type: "Organization", title: "ABC Textiles Ltd", description: "Growth plan · 420 seats · SSO issue reported today.", meta: ["Growth", "Attention"], category: "Textiles", cta: "View Organization", href: "/platform-admin/organizations" },
      { id: "n1", type: "Tenant", title: "tenant: acme-corp", description: "Region ap-south-1 · custom domain learn.acmecorp.com · RLS policy v3.", meta: ["ap-south-1"], category: "Tenants", cta: "Tenant Details", href: "/platform-admin/organizations" },
      { id: "n2", type: "Tenant", title: "tenant: northwind-logistics", description: "Region ap-south-1 · onboarded Sep 24, 2026 · 1,200 seats.", meta: ["ap-south-1"], category: "Tenants", cta: "Tenant Details", href: "/platform-admin/organizations" },
      { id: "f1", type: "Infrastructure", title: "transcoder-04", description: "Transcoding node · 3 failed jobs in the last hour · machine learning lecture uploads queued.", meta: ["Degraded"], category: "Transcoding", cta: "View Node", href: "/platform-admin/transcoding" },
      { id: "f2", type: "Infrastructure", title: "db-ap-south-2", description: "PostgreSQL read replica · replication lag 30s.", meta: ["Warning"], category: "Database", cta: "View Health", href: "/platform-admin/infrastructure" },
    ],
  },
};
