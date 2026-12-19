import { Activity, Database, HardDrive, Cog, Video, Mail, FileBarChart, RefreshCw } from "lucide-react";
import type { StatusTone } from "@/lib/types";

export const platformStats = {
  totalOrganizations: { value: "24", trendLabel: "+3 this month" },
  activeLearners: { value: "12,482", trendLabel: "+12% from last month" },
  allocatedSeats: { value: "15,000", utilization: 72 },
  monthlyGrowth: { value: "+18%", subtitle: "Learners, MoM" },
};

export const heroStats = [
  { id: "status", label: "All systems operational" },
  { id: "orgs", label: "24 organizations" },
  { id: "learners", label: "12,482 learners" },
  { id: "growing", label: "Growing together" },
];

export type HealthStatus = "Operational" | "Healthy";

export interface SystemHealthTile {
  id: string;
  icon: typeof Activity;
  label: string;
  value: string;
  statusLine: string;
  tone: StatusTone;
}

export const systemHealthTiles: SystemHealthTile[] = [
  { id: "api-uptime", icon: Activity, label: "API Uptime", value: "99.98%", statusLine: "Operational", tone: "success" },
  { id: "database-health", icon: Database, label: "Database Health", value: "Healthy", statusLine: "Response time 24ms", tone: "info" },
  { id: "storage-usage", icon: HardDrive, label: "Storage Usage", value: "68%", statusLine: "1.36 TB of 2 TB", tone: "neutral" },
  { id: "worker-queue-health", icon: Cog, label: "Worker Queue Health", value: "Healthy", statusLine: "3 of 3 workers online", tone: "success" },
];

export const organizationGrowthLabels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
export const organizationGrowthData = [
  { label: "Jan", value: 12 },
  { label: "Feb", value: 14 },
  { label: "Mar", value: 17 },
  { label: "Apr", value: 20 },
  { label: "May", value: 22 },
  { label: "Jun", value: 24 },
];

export interface TopOrgSeatAllocation {
  id: string;
  code: string;
  name: string;
  assigned: number;
  total: number;
  percent: number;
}

export const topOrgSeatAllocations: TopOrgSeatAllocation[] = [
  { id: "1", code: "AC", name: "Acme Corp", assigned: 860, total: 1000, percent: 86 },
  { id: "2", code: "GT", name: "GlobalTech", assigned: 650, total: 1000, percent: 65 },
  { id: "3", code: "IS", name: "InnovateSoft", assigned: 420, total: 500, percent: 84 },
  { id: "4", code: "BL", name: "BrightLearn", assigned: 310, total: 500, percent: 62 },
  { id: "5", code: "NS", name: "NextStep Ltd.", assigned: 280, total: 500, percent: 56 },
];

export type OrgPlan = "Enterprise" | "Business" | "Growth";
export type OrgStatus = "Active" | "Suspended";

export const orgStatusTone: Record<OrgStatus, StatusTone> = {
  Active: "success",
  Suspended: "danger",
};

export interface RecentOrganization {
  id: string;
  code: string;
  name: string;
  admin: string;
  plan: OrgPlan;
  activeLearners: number;
  status: OrgStatus;
  created: string;
}

export const recentOrganizations: RecentOrganization[] = [
  { id: "1", code: "AC", name: "Acme Corp", admin: "Sarah Khan", plan: "Enterprise", activeLearners: 860, status: "Active", created: "Jun 14, 2024" },
  { id: "2", code: "GT", name: "GlobalTech", admin: "Rahul Mehta", plan: "Business", activeLearners: 650, status: "Active", created: "Jun 10, 2024" },
  { id: "3", code: "IS", name: "InnovateSoft", admin: "Amina Rahman", plan: "Business", activeLearners: 420, status: "Active", created: "Jun 05, 2024" },
  { id: "4", code: "BL", name: "BrightLearn", admin: "Daniel Kim", plan: "Growth", activeLearners: 310, status: "Active", created: "May 28, 2024" },
  { id: "5", code: "NS", name: "NextStep Ltd.", admin: "Fatima Noor", plan: "Growth", activeLearners: 280, status: "Active", created: "May 20, 2024" },
];

export type AlertCategory = "Support Tickets" | "Infrastructure" | "Audit Logs";
export type AlertSeverity = "High" | "Medium" | "Low";

export const alertSeverityTone: Record<AlertSeverity, StatusTone> = {
  High: "danger",
  Medium: "warning",
  Low: "success",
};

export const alertCategoryCounts: Record<AlertCategory, number> = {
  "Support Tickets": 3,
  Infrastructure: 2,
  "Audit Logs": 5,
};

export interface PlatformAlert {
  id: string;
  icon: "AlertTriangle" | "Info" | "Ticket";
  title: string;
  subtitle: string;
  meta: string;
  severity: AlertSeverity;
}

export const platformAlerts: PlatformAlert[] = [
  { id: "1", icon: "AlertTriangle", title: "Video not processing", subtitle: "BrightLearn · #SUP-1042", meta: "2h ago", severity: "High" },
  { id: "2", icon: "Info", title: "SSO configuration help", subtitle: "GlobalTech · #SUP-1041", meta: "5h ago", severity: "Medium" },
  { id: "3", icon: "Ticket", title: "Add more seats", subtitle: "Acme Corp · #SUP-1040", meta: "1d ago", severity: "Low" },
];

export type TranscodingStatus = "Transcoding" | "Processing" | "Completed";

export const transcodingStatusTone: Record<TranscodingStatus, StatusTone> = {
  Transcoding: "info",
  Processing: "warning",
  Completed: "success",
};

export interface TranscodingJob {
  id: string;
  title: string;
  organization: string;
  progress: number;
  status: TranscodingStatus;
  added: string;
}

export const transcodingQueue: TranscodingJob[] = [
  { id: "1", title: "Leadership Essentials.mp4", organization: "Acme Corp", progress: 78, status: "Transcoding", added: "2h ago" },
  { id: "2", title: "Product Training Module 1.mp4", organization: "GlobalTech", progress: 42, status: "Processing", added: "3h ago" },
  { id: "3", title: "Compliance Video.mp4", organization: "InnovateSoft", progress: 100, status: "Completed", added: "6h ago" },
];

export type JobHealthStatus = "Healthy";

export interface BackgroundJob {
  id: string;
  jobType: string;
  icon: typeof Video;
  status: JobHealthStatus;
  queue: number;
  lastRun: string;
}

export const backgroundJobs: BackgroundJob[] = [
  { id: "1", jobType: "Video Transcoding", icon: Video, status: "Healthy", queue: 3, lastRun: "2m ago" },
  { id: "2", jobType: "Email Notifications", icon: Mail, status: "Healthy", queue: 0, lastRun: "5m ago" },
  { id: "3", jobType: "Report Generation", icon: FileBarChart, status: "Healthy", queue: 1, lastRun: "12m ago" },
  { id: "4", jobType: "Data Sync", icon: RefreshCw, status: "Healthy", queue: 0, lastRun: "15m ago" },
];
