import "server-only";
import { getOrganizationDetail } from "@/lib/data/organizationDetail";
import { orgSeatAllocations, renewalAlerts, seatAdjustmentHistory, upgradeRequests } from "@/lib/data/seatManagement";
import { INITIAL_RECENT_ACTIVE, INITIAL_REQUESTS, INITIAL_USERS } from "@/lib/data/platform/users";
import { INITIAL_EVENTS, INITIAL_INCIDENTS, INITIAL_MAINTENANCE, INITIAL_REGIONS, INITIAL_SERVICES } from "@/lib/data/platform/infrastructure";
import { INITIAL_ACTIVITY as TRANSCODING_ACTIVITY, INITIAL_FAILURES, INITIAL_JOBS, INITIAL_NODES } from "@/lib/data/platform/transcoding";
import { MASTER_ACTIVITY_REPORTS, MASTER_ORGS, MASTER_SCHEDULED_REPORTS } from "@/lib/data/platform/reports";
import { INITIAL_ACTIVITY as SUPPORT_ACTIVITY, INITIAL_AGENTS, INITIAL_LIVE_CALLS, INITIAL_PRIORITY_QUEUE, INITIAL_SESSIONS } from "@/lib/data/platform/support";
import { ORG_ACTIVITY, ORG_ANNOUNCEMENTS, ORG_APPROVALS, ORG_COMPLIANCE, ORG_DEPARTMENTS, ORG_SESSIONS } from "@/lib/data/orgDashboard";
import { ORG_EMPLOYEES, ORG_INVITATIONS } from "@/lib/data/orgEmployees";
import { ORG_PROGRAMS } from "@/lib/data/orgPrograms";
import { ORG_DEPARTMENT_RECORDS, ORG_DEPARTMENT_UPDATES } from "@/lib/data/orgDepartments";
import { ORG_LEARNING_PLANS, ORG_PLAN_UPDATES } from "@/lib/data/orgLearningPlans";
import { ORG_COURSES, ORG_COURSE_UPDATES } from "@/lib/data/orgCourses";
import { ORG_TRAINERS, ORG_TRAINER_APPLICATIONS, ORG_TRAINER_SESSIONS, ORG_TRAINER_UPDATES } from "@/lib/data/orgTrainers";
import { ORG_SESSION_RECORDS, ORG_SESSION_UPDATES } from "@/lib/data/orgSessions";
import { ORG_ASSESSMENTS, ORG_ASSESSMENT_UPDATES } from "@/lib/data/orgAssessments";
import { ORG_CERTIFICATES, ORG_CERTIFICATE_TEMPLATES, ORG_CERTIFICATE_UPDATES } from "@/lib/data/orgCertificates";
import { ORG_COURSE_STATS, ORG_REPORT_FACTS, ORG_REPORT_SCHEDULES, ORG_REPORTS } from "@/lib/data/orgReports";
import { ORG_ANNOUNCEMENT_RECORDS, ORG_ANNOUNCEMENT_TEMPLATES, ORG_ANNOUNCEMENT_UPDATES } from "@/lib/data/orgAnnouncements";
import { DEFAULT_SETTINGS, ORG_CONFIG_ACTIVITY, ORG_INTEGRATIONS, ORG_NOTIFICATION_RULES } from "@/lib/data/orgSettings";
import { COMPLIANCE_CERTIFICATES, COMPLIANCE_DEPARTMENTS, COMPLIANCE_POLICIES, COMPLIANCE_TRAININGS, COMPLIANCE_UPDATES } from "@/lib/data/orgCompliance";
import { FEEDBACK_COURSES, FEEDBACK_SURVEYS, FEEDBACK_TRAINERS, FEEDBACK_UPDATES } from "@/lib/data/orgFeedback";
import { COMPETENCY_UPDATES, DEVELOPMENT_AREAS, SKILL_DEPT_ROLES, SKILL_GAPS, SKILLS } from "@/lib/data/orgSkills";
import { ENROLLMENT_ARCHIVE, ENROLLMENT_UPDATES, ENROLLMENTS } from "@/lib/data/orgEnrollments";
import { CAREER_PATHS, CAREER_UPDATES, CRITICAL_ROLES, MAPPED_EMPLOYEES, PATH_ASSIGNMENTS } from "@/lib/data/orgCareer";
import { CALENDAR_EVENTS } from "@/lib/data/orgCalendar";
import { APPROVAL_ACTIVITY, APPROVAL_POLICIES, APPROVAL_REQUESTS } from "@/lib/data/orgApprovals";
import { BUDGET_ALLOCATIONS, BUDGET_EXPENSES, BUDGET_REQUESTS, VENDOR_PAYMENTS } from "@/lib/data/orgBudget";
import { VENDORS, VENDOR_CONTRACTS, VENDOR_PROGRAMS, VENDOR_REVIEWS, VENDOR_SPEND, VENDOR_UPDATES } from "@/lib/data/orgVendors";
import { ACCESS_REQUESTS, ACCESS_ROLES, ACCESS_USERS, PERMISSION_GROUPS, ROLE_ASSIGNMENTS, ROLE_CHANGES } from "@/lib/data/orgRoles";
import { EXPORT_JOBS, FLAGGED_EVENTS, RETENTION_DATASETS, RETENTION_SETTINGS, SCHEDULED_REPORTS } from "@/lib/data/orgAudit";
import { OFFICE_LOCATIONS, ORG_CONTACTS, ORG_METRICS, ORG_PROFILE, PROFILE_UPDATES } from "@/lib/data/orgProfile";
import { BRAND_ASSETS, BRAND_CONTACTS, BRAND_ITEMS, BRAND_SETTINGS, BRAND_TEMPLATES, BRAND_THEMES, BRAND_UPDATES } from "@/lib/data/orgBranding";
import { SEATS, SEAT_DEPARTMENTS, SEAT_PLANS, SEAT_REQUESTS, SEAT_TREND, SEAT_UPDATES, SEAT_WAITLIST } from "@/lib/data/orgSeats";
import { platformAuditLogEntries } from "@/lib/data/platformAuditLogs";
import { DEFAULT_ALERT_CHANNELS, DEFAULT_ALERT_RULES, platformNotifications } from "@/lib/data/notificationsAlerts";
import { billingInvoices, billingOrgs, billingTransactions } from "@/lib/data/platformBilling";
import {
  DEFAULT_INTEGRATIONS,
  DEFAULT_PLATFORM_SETTINGS,
  DEFAULT_REGIONS,
  seedConfigActivity,
} from "@/lib/data/platformSettings";

// Seed data for every collection served by /api/platform/store/[collection].
// A collection is seeded the first time it is read; DELETE on the route reseeds it.

const doc = <T extends object>(value: T) => [{ ...value, id: "doc" }];

export const PLATFORM_SEEDS = {
  // Organization Admin — Screen 1 (Organization Dashboard)
  "org.departments": () => ORG_DEPARTMENTS,
  "org.compliance": () => ORG_COMPLIANCE,
  "org.sessions": () => ORG_SESSIONS,
  "org.approvals": () => ORG_APPROVALS,
  "org.activity": () => ORG_ACTIVITY,
  "org.announcements": () => ORG_ANNOUNCEMENTS,

  // Organization Admin — Screen 2 (Employees)
  "org.employees": () => ORG_EMPLOYEES,
  "org.invitations": () => ORG_INVITATIONS,

  // Organization Admin — Screen 3 (Manage Training Programs)
  "org.programs": () => ORG_PROGRAMS,

  // Organization Admin — Screen 4 (Departments)
  "org.departmentDirectory": () => ORG_DEPARTMENT_RECORDS,
  "org.departmentUpdates": () => ORG_DEPARTMENT_UPDATES,

  // Organization Admin — Screen 5 (Learning Plans)
  "org.learningPlans": () => ORG_LEARNING_PLANS,
  "org.planUpdates": () => ORG_PLAN_UPDATES,

  // Organization Admin — Screen 6 (Courses)
  "org.courses": () => ORG_COURSES,
  "org.courseUpdates": () => ORG_COURSE_UPDATES,

  // Organization Admin — Screen 7 (Trainers)
  "org.trainers": () => ORG_TRAINERS,
  "org.trainerSessions": () => ORG_TRAINER_SESSIONS,
  "org.trainerApplications": () => ORG_TRAINER_APPLICATIONS,
  "org.trainerUpdates": () => ORG_TRAINER_UPDATES,

  // Organization Admin — Screen 8 (Sessions)
  "org.sessionDirectory": () => ORG_SESSION_RECORDS,
  "org.sessionUpdates": () => ORG_SESSION_UPDATES,

  // Organization Admin — Screen 9 (Assessments)
  "org.assessments": () => ORG_ASSESSMENTS,
  "org.assessmentUpdates": () => ORG_ASSESSMENT_UPDATES,

  // Organization Admin — Screen 10 (Certificates)
  "org.certificates": () => ORG_CERTIFICATES,
  "org.certificateTemplates": () => ORG_CERTIFICATE_TEMPLATES,
  "org.certificateUpdates": () => ORG_CERTIFICATE_UPDATES,

  // Organization Admin — Screen 11 (Reports)
  "org.reportFacts": () => ORG_REPORT_FACTS,
  "org.courseStats": () => ORG_COURSE_STATS,
  "org.reports": () => ORG_REPORTS,
  "org.reportSchedules": () => ORG_REPORT_SCHEDULES,

  // Organization Admin — Screen 12 (Announcements)
  "org.announcementRecords": () => ORG_ANNOUNCEMENT_RECORDS,
  "org.announcementTemplates": () => ORG_ANNOUNCEMENT_TEMPLATES,
  "org.announcementUpdates": () => ORG_ANNOUNCEMENT_UPDATES,
  // Organization Admin — Screen 13 (Settings)
  "org.settings": () => [DEFAULT_SETTINGS],
  "org.integrations": () => ORG_INTEGRATIONS,
  "org.notificationRules": () => ORG_NOTIFICATION_RULES,
  "org.configActivity": () => ORG_CONFIG_ACTIVITY,
  // Organization Admin — Screen 14 (Compliance & Mandatory Training)
  "org.complianceTrainings": () => COMPLIANCE_TRAININGS,
  "org.complianceDepartments": () => COMPLIANCE_DEPARTMENTS,
  "org.compliancePolicies": () => COMPLIANCE_POLICIES,
  "org.complianceCertificates": () => COMPLIANCE_CERTIFICATES,
  "org.complianceUpdates": () => COMPLIANCE_UPDATES,
  // Organization Admin — Screen 15 (Feedback & Surveys)
  "org.feedbackSurveys": () => FEEDBACK_SURVEYS,
  "org.feedbackCourses": () => FEEDBACK_COURSES,
  "org.feedbackTrainers": () => FEEDBACK_TRAINERS,
  "org.feedbackUpdates": () => FEEDBACK_UPDATES,
  // Organization Admin — Screen 16 (Skills & Competencies)
  "org.skillDeptRoles": () => SKILL_DEPT_ROLES,
  "org.skills": () => SKILLS,
  "org.skillGaps": () => SKILL_GAPS,
  "org.developmentAreas": () => DEVELOPMENT_AREAS,
  "org.competencyUpdates": () => COMPETENCY_UPDATES,
  // Organization Admin — Screen 17 (Enrollments & Assignments)
  "org.enrollments": () => ENROLLMENTS,
  "org.enrollmentArchive": () => ENROLLMENT_ARCHIVE,
  "org.enrollmentUpdates": () => ENROLLMENT_UPDATES,
  // Organization Admin — Screen 18 (Career Development Paths)
  "org.careerPaths": () => CAREER_PATHS,
  "org.mappedEmployees": () => MAPPED_EMPLOYEES,
  "org.pathAssignments": () => PATH_ASSIGNMENTS,
  "org.criticalRoles": () => CRITICAL_ROLES,
  "org.careerUpdates": () => CAREER_UPDATES,
  // Organization Admin — Screen 19 (Learning Calendar & Events)
  "org.calendarEvents": () => CALENDAR_EVENTS,
  // Organization Admin — Screen 20 (Approval Center)
  "org.approvalRequests": () => APPROVAL_REQUESTS,
  "org.approvalActivity": () => APPROVAL_ACTIVITY,
  "org.approvalPolicies": () => APPROVAL_POLICIES,
  "org.budgetAllocations": () => BUDGET_ALLOCATIONS,
  "org.budgetExpenses": () => BUDGET_EXPENSES,
  "org.budgetRequests": () => BUDGET_REQUESTS,
  "org.vendorPayments": () => VENDOR_PAYMENTS,
  "org.vendors": () => VENDORS,
  "org.vendorContracts": () => VENDOR_CONTRACTS,
  "org.vendorPrograms": () => VENDOR_PROGRAMS,
  "org.vendorReviews": () => VENDOR_REVIEWS,
  "org.vendorSpend": () => VENDOR_SPEND,
  "org.vendorUpdates": () => VENDOR_UPDATES,
  "org.accessRoles": () => ACCESS_ROLES,
  "org.accessUsers": () => ACCESS_USERS,
  "org.roleAssignments": () => ROLE_ASSIGNMENTS,
  "org.accessRequests": () => ACCESS_REQUESTS,
  "org.roleChanges": () => ROLE_CHANGES,
  "org.permissionGroups": () => PERMISSION_GROUPS,
  "org.auditEvents": () => [],
  "org.exportJobs": () => EXPORT_JOBS,
  "org.auditFlags": () => FLAGGED_EVENTS,
  "org.auditSchedules": () => SCHEDULED_REPORTS,
  "org.retentionDatasets": () => RETENTION_DATASETS,
  "org.retentionSettings": () => RETENTION_SETTINGS,
  "org.complianceShares": () => [],
  "org.profile": () => ORG_PROFILE,
  "org.officeLocations": () => OFFICE_LOCATIONS,
  "org.orgContacts": () => ORG_CONTACTS,
  "org.orgMetrics": () => ORG_METRICS,
  "org.profileUpdates": () => PROFILE_UPDATES,
  "org.brandSettings": () => BRAND_SETTINGS,
  "org.brandAssets": () => BRAND_ASSETS,
  "org.brandTemplates": () => BRAND_TEMPLATES,
  "org.brandThemes": () => BRAND_THEMES,
  "org.brandItems": () => BRAND_ITEMS,
  "org.brandUpdates": () => BRAND_UPDATES,
  "org.brandContacts": () => BRAND_CONTACTS,
  "org.seatDepartments": () => SEAT_DEPARTMENTS,
  "org.seats": () => SEATS,
  "org.seatPlans": () => SEAT_PLANS,
  "org.seatRequests": () => SEAT_REQUESTS,
  "org.seatUpdates": () => SEAT_UPDATES,
  "org.seatTrend": () => SEAT_TREND,
  "org.seatWaitlist": () => SEAT_WAITLIST,

  // Screen 4 — Organization Details
  "organizations.members": () => getOrganizationDetail("1").teamMembers.map((m) => ({ ...m, id: `1-${m.id}`, orgId: "1" })),

  // Screen 6 — License / Seat Management
  "seats.orgs": () => orgSeatAllocations,
  "seats.history": () => seatAdjustmentHistory,
  "seats.upgrades": () => upgradeRequests,
  "seats.renewals": () => renewalAlerts,

  // Screen 7 — User Overview
  "users.list": () => INITIAL_USERS,
  "users.requests": () => INITIAL_REQUESTS,
  "users.recentActive": () => INITIAL_RECENT_ACTIVE,

  // Screen 8 — Infrastructure Health
  "infrastructure.services": () => INITIAL_SERVICES,
  "infrastructure.regions": () => INITIAL_REGIONS,
  "infrastructure.incidents": () => INITIAL_INCIDENTS,
  "infrastructure.maintenance": () => INITIAL_MAINTENANCE,
  "infrastructure.events": () => INITIAL_EVENTS,

  // Screen 9 — Transcoding Queue
  "transcoding.jobs": () => INITIAL_JOBS,
  "transcoding.failures": () => INITIAL_FAILURES,
  "transcoding.nodes": () => INITIAL_NODES,
  "transcoding.activity": () => TRANSCODING_ACTIVITY,

  // Screen 10 — Global Reports
  "reports.orgs": () => MASTER_ORGS,
  "reports.scheduled": () => MASTER_SCHEDULED_REPORTS,
  "reports.activity": () => MASTER_ACTIVITY_REPORTS,
  "reports.userScheduled": () => [],
  "reports.userActivity": () => [],

  // Screen 11 — Support Sessions
  "support.sessions": () => INITIAL_SESSIONS,
  "support.liveCalls": () => INITIAL_LIVE_CALLS,
  "support.priorityQueue": () => INITIAL_PRIORITY_QUEUE,
  "support.activity": () => SUPPORT_ACTIVITY,
  "support.agents": () => INITIAL_AGENTS,

  // Screen 12 — Audit Logs
  "audit.entries": () => platformAuditLogEntries,
  "audit.state": () => doc({ reviewed: [] as string[], blocked: [] as string[], lastReview: { time: new Date(2024, 10, 1, 9, 0).getTime(), by: "System" } }),

  // Screen 13 — Settings
  "settings.saved": () => doc(DEFAULT_PLATFORM_SETTINGS),
  "settings.integrations": () => doc(DEFAULT_INTEGRATIONS),
  "settings.regions": () => DEFAULT_REGIONS,
  "settings.plan": () => doc({ plan: "Enterprise" }),
  "settings.activity": () => seedConfigActivity(Date.now()),

  // Screen 14 — Notifications & Alerts
  "notifications.items": () => platformNotifications,
  "notifications.rules": () => DEFAULT_ALERT_RULES,
  "notifications.channels": () => doc(DEFAULT_ALERT_CHANNELS),

  // Screen 15 — Billing & Revenue
  "billing.orgs": () => billingOrgs,
  "billing.invoices": () => billingInvoices,
  "billing.transactions": () => billingTransactions,
  "billing.reminders": () => [] as { id: string; time: number }[],
} satisfies Record<string, () => unknown[]>;

export type PlatformCollection = keyof typeof PLATFORM_SEEDS;
