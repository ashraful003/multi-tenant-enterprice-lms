// Platform Admin — Screen 8 (Infrastructure Health)
// Seed data for the local server store (see lib/server/platformSeeds.ts).

export interface ServiceItem {
  id: string;
  name: string;
  iconName: "network" | "lock" | "database" | "folder" | "mail" | "barchart" | "playcircle" | "link";
  status: "Healthy" | "Degraded" | "Incident" | "Maintenance";
  responseTime: string;
  responseMs: number;
  region: string;
  lastChecked: string;
}

export interface RegionItem {
  id: string;
  region: string;
  code: "US" | "EU" | "SG";
  location: string;
  uptime: string;
  status: "Healthy" | "Degraded";
  latency: string;
  latencyMs: number;
}

export interface IncidentItem {
  id: string;
  severity: "High" | "Medium" | "Low";
  service: string;
  description: string;
  started: string;
  status: "Investigating" | "Monitoring" | "Open" | "Resolved";
  impactDetail?: string;
  assignedTo?: string;
}

export interface MaintenanceItem {
  id: string;
  date: string;
  timeWindow: string;
  service: string;
  description: string;
  impact: "Minimal" | "Partial" | "Full";
}

export interface InfrastructureEventItem {
  id: string;
  title: string;
  subtitle: string;
  type: "success" | "info" | "warning" | "neutral";
  timeAgo: string;
}

export const INITIAL_SERVICES: ServiceItem[] = [
  { id: "srv-1", name: "API Gateway", iconName: "network", status: "Healthy", responseTime: "145 ms", responseMs: 145, region: "Global", lastChecked: "2 minutes ago" },
  { id: "srv-2", name: "Authentication", iconName: "lock", status: "Healthy", responseTime: "98 ms", responseMs: 98, region: "Global", lastChecked: "2 minutes ago" },
  { id: "srv-3", name: "Database Cluster", iconName: "database", status: "Degraded", responseTime: "320 ms", responseMs: 320, region: "US East", lastChecked: "3 minutes ago" },
  { id: "srv-4", name: "File Storage", iconName: "folder", status: "Healthy", responseTime: "112 ms", responseMs: 112, region: "Global", lastChecked: "2 minutes ago" },
  { id: "srv-5", name: "Notification Service", iconName: "mail", status: "Healthy", responseTime: "186 ms", responseMs: 186, region: "Global", lastChecked: "4 minutes ago" },
  { id: "srv-6", name: "Analytics Engine", iconName: "barchart", status: "Healthy", responseTime: "205 ms", responseMs: 205, region: "US East", lastChecked: "2 minutes ago" },
  { id: "srv-7", name: "Learning Delivery", iconName: "playcircle", status: "Incident", responseTime: "1.2 s", responseMs: 1200, region: "Global", lastChecked: "1 minute ago" },
  { id: "srv-8", name: "SSO Service", iconName: "link", status: "Maintenance", responseTime: "—", responseMs: 0, region: "Global", lastChecked: "6 minutes ago" },
];

export const INITIAL_REGIONS: RegionItem[] = [
  { id: "reg-1", region: "US East", code: "US", location: "N. Virginia (us-east-1)", uptime: "99.99%", status: "Healthy", latency: "28 ms", latencyMs: 28 },
  { id: "reg-2", region: "Europe West", code: "EU", location: "Frankfurt (eu-west-1)", uptime: "99.97%", status: "Healthy", latency: "86 ms", latencyMs: 86 },
  { id: "reg-3", region: "Asia South", code: "SG", location: "Singapore (ap-southeast-1)", uptime: "99.96%", status: "Degraded", latency: "142 ms", latencyMs: 142 },
];

export const INITIAL_INCIDENTS: IncidentItem[] = [
  {
    id: "inc-1",
    severity: "High",
    service: "Learning Delivery",
    description: "Video delivery latency elevated",
    started: "Oct 31, 10:24 AM",
    status: "Investigating",
    impactDetail: "CDN edge buffer time increased by 38% for streaming video playback in Europe and APAC regions.",
    assignedTo: "DevOps Team (Sarah Jenkins)",
  },
  {
    id: "inc-2",
    severity: "Medium",
    service: "Database Cluster",
    description: "Read replica lag detected",
    started: "Oct 31, 08:17 AM",
    status: "Monitoring",
    impactDetail: "US-East secondary replica running 4.2 seconds behind primary node due to bulk seat allocation export.",
    assignedTo: "Database Reliability (David Chen)",
  },
  {
    id: "inc-3",
    severity: "Low",
    service: "Analytics Engine",
    description: "High memory usage (76%)",
    started: "Oct 31, 06:03 AM",
    status: "Open",
    impactDetail: "Batch aggregation jobs holding heap memory. Auto-scaling instance queued to scale cluster.",
    assignedTo: "Platform Infra (Unassigned)",
  },
];

export const INITIAL_MAINTENANCE: MaintenanceItem[] = [
  {
    id: "maint-1",
    date: "Nov 02, 2024",
    timeWindow: "01:00 AM – 03:00 AM",
    service: "SSO Service",
    description: "Version upgrade to v2.4.0",
    impact: "Minimal",
  },
  {
    id: "maint-2",
    date: "Nov 05, 2024",
    timeWindow: "02:00 AM – 04:00 AM",
    service: "Database Cluster",
    description: "Planned maintenance",
    impact: "Partial",
  },
  {
    id: "maint-3",
    date: "Nov 10, 2024",
    timeWindow: "01:00 AM – 05:00 AM",
    service: "File Storage",
    description: "Infrastructure scaling",
    impact: "Minimal",
  },
];

export const INITIAL_EVENTS: InfrastructureEventItem[] = [
  { id: "ev-1", title: "Deployment completed", subtitle: "Learning Service v3.2.1", type: "success", timeAgo: "12 minutes ago" },
  { id: "ev-2", title: "Auto-scaling triggered", subtitle: "Increased 3 instances", type: "info", timeAgo: "28 minutes ago" },
  { id: "ev-3", title: "Failover recovered", subtitle: "US East (auto-recovery)", type: "warning", timeAgo: "1 hour ago" },
  { id: "ev-4", title: "Backup completed", subtitle: "Database (2.4 GB)", type: "neutral", timeAgo: "3 hours ago" },
  { id: "ev-5", title: "Security scan completed", subtitle: "No vulnerabilities", type: "success", timeAgo: "5 hours ago" },
];

// 30 Days Uptime Points matching the target chart
export const BASE_UPTIME_POINTS = [
  98.6, 99.2, 99.8, 99.7, 99.85, 99.9, 99.85, 99.92, 99.94, 99.91,
  99.95, 99.92, 99.96, 99.94, 99.97, 99.95, 99.96, 99.98, 99.97, 99.95,
  99.97, 99.98, 99.96, 99.98, 99.97, 99.99, 99.97, 99.98, 99.99, 99.98,
];
