import { FileEdit, UserPlus2, Users2, Wallet, ShieldCheck } from "lucide-react";
import type { StatusTone } from "@/lib/types";
import type { OrganizationInfoField } from "@/lib/data/organization";
import type { FeedItem } from "@/components/cards/FeedCard";

export interface PrimaryAdmin {
  name: string;
  title: string;
  email: string;
  phone: string;
  workEmail: string;
  department: string;
  role: string;
  lastActive: string;
}

export interface SeatBreakdownItem {
  label: string;
  value: number;
  percent?: number;
  color: string;
}

export interface BillingField {
  label: string;
  value: string;
  dotTone?: StatusTone;
}

export type ComplianceStatus = "Good" | "Enabled" | "Active";
export const complianceStatusTone: Record<ComplianceStatus, StatusTone> = {
  Good: "success",
  Enabled: "success",
  Active: "success",
};

export interface ComplianceItem {
  label: string;
  value: string;
  badge?: { label: string; tone: StatusTone };
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
  status: "Active" | "Pending" | "Suspended";
  lastActive: string;
  avatarUrl?: string;
}

export type TicketStatus = "Pending" | "In Progress" | "Resolved";
export const ticketStatusTone: Record<TicketStatus, StatusTone> = {
  Pending: "warning",
  "In Progress": "info",
  Resolved: "success",
};

export interface SupportTicket {
  id: string;
  subject: string;
  category: string;
  status: TicketStatus;
  created: string;
  assignee?: string;
}

export interface OrganizationDetail {
  id: string;
  code: string;
  name: string;
  tagline: string;
  status: "Active" | "Suspended";
  planType: string;
  planNote: string;
  activeLearners: number;
  activeLearnersTrend: string;
  seatsUsed: number;
  seatsTotal: number;
  seatPercent: number;
  renewalDate: string;
  renewalNote: string;
  monthlyRevenue: string;
  revenueNote: string;
  profileFields: OrganizationInfoField[];
  admin: PrimaryAdmin;
  seatBreakdown: SeatBreakdownItem[];
  pendingInvitations: number;
  billingFields: BillingField[];
  paymentMethod: { brand: string; last4: string };
  learnerGrowthLabels: string[];
  learnerGrowthValues: number[];
  learnerGrowthTotal: number;
  learnerGrowthTrend: string;
  courseActivityValues: number[];
  courseActivityTotal: number;
  courseActivityTrend: string;
  complianceItems: ComplianceItem[];
  recentActivity: FeedItem[];
  teamMembers: TeamMember[];
  supportTickets: SupportTicket[];
}

const acmeCorp: OrganizationDetail = {
  id: "1",
  code: "AC",
  name: "Acme Corp",
  tagline: "Leading innovation through people development",
  status: "Active",
  planType: "Enterprise",
  planNote: "Custom Plan",
  activeLearners: 860,
  activeLearnersTrend: "+12% from last month",
  seatsUsed: 860,
  seatsTotal: 1000,
  seatPercent: 86,
  renewalDate: "Jun 14, 2025",
  renewalNote: "In 28 days",
  monthlyRevenue: "$2,500",
  revenueNote: "Enterprise plan",
  profileFields: [
    { label: "Organization Name", value: "Acme Corp" },
    { label: "Industry", value: "Technology" },
    { label: "Company Size", value: "1,000 - 5,000 employees" },
    { label: "Country / Region", value: "United States" },
    { label: "Custom Domain", value: "acme.proshikhon.com" },
    { label: "Contact Email", value: "learning@acme.com", href: "mailto:learning@acme.com" },
    { label: "Phone Number", value: "+1 (201) 555-0123" },
    { label: "Organization ID", value: "org_01H8F7K9Z3" },
    { label: "Created Date", value: "Jan 15, 2024" },
    { label: "Plan Status", value: "Active", dotTone: "success" },
  ],
  admin: {
    name: "Sarah Khan",
    title: "Head of Learning & Development",
    email: "sarah.khan@acme.com",
    phone: "+1 (201) 555-0123",
    workEmail: "sarah.khan@acme.com",
    department: "Learning & Development",
    role: "Organization Admin",
    lastActive: "2 hours ago",
  },
  seatBreakdown: [
    { label: "Active Learners", value: 860, percent: 86, color: "#2563eb" },
    { label: "Available Seats", value: 140, percent: 14, color: "#cbd5e1" },
    { label: "Pending Invitations", value: 24, color: "#f59e0b" },
  ],
  pendingInvitations: 24,
  billingFields: [
    { label: "Plan Type", value: "Enterprise" },
    { label: "Billing Cycle", value: "Monthly" },
    { label: "Next Invoice Date", value: "Jun 14, 2025" },
    { label: "Estimated Monthly Cost", value: "$2,500" },
    { label: "Renewal Status", value: "Auto-renew", dotTone: "success" },
    { label: "Payment Status", value: "Current", dotTone: "success" },
  ],
  paymentMethod: { brand: "VISA", last4: "4242" },
  learnerGrowthLabels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
  learnerGrowthValues: [520, 610, 690, 750, 810, 860],
  learnerGrowthTotal: 860,
  learnerGrowthTrend: "+18% from last month",
  courseActivityValues: [820, 1100, 1300, 1500, 1600, 1842],
  courseActivityTotal: 1842,
  courseActivityTrend: "+25% from last month",
  complianceItems: [
    { label: "Security Posture", value: "", badge: { label: "Good", tone: "success" } },
    { label: "SSO (Single Sign-On)", value: "", badge: { label: "Enabled", tone: "success" } },
    { label: "Data Residency", value: "US (North America)" },
    { label: "Audit Log Status", value: "", badge: { label: "Active", tone: "success" } },
    { label: "System Uptime (Last 30 days)", value: "", badge: { label: "99.98%", tone: "success" } },
  ],
  recentActivity: [
    { id: "1", title: "Organization settings updated", subtitle: "by Sarah Khan", icon: FileEdit, iconTone: "info", meta: "2h ago" },
    { id: "2", title: "New user invited (Ali Raza)", subtitle: "by Sarah Khan", icon: UserPlus2, iconTone: "success", meta: "5h ago" },
    { id: "3", title: "Seat allocation increased (+50)", subtitle: "by Platform Admin", icon: Users2, iconTone: "info", meta: "1d ago" },
    { id: "4", title: "Course assigned to 120 learners", subtitle: "by Sarah Khan", icon: Wallet, iconTone: "neutral", meta: "2d ago" },
    { id: "5", title: "SSO configuration updated", subtitle: "by Platform Admin", icon: ShieldCheck, iconTone: "info", meta: "3d ago" },
  ],
  teamMembers: [
    { id: "1", name: "Sarah Khan", email: "sarah.khan@acme.com", role: "Org Admin", department: "L&D", status: "Active", lastActive: "2h ago", avatarUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=128&auto=format&fit=crop" },
    { id: "2", name: "Rahul Mehta", email: "rahul.mehta@acme.com", role: "Manager", department: "Engineering", status: "Active", lastActive: "5h ago", avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=128&auto=format&fit=crop" },
    { id: "3", name: "Amina Rahman", email: "amina.rahman@acme.com", role: "Manager", department: "HR", status: "Active", lastActive: "1d ago", avatarUrl: "https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=128&auto=format&fit=crop" },
    { id: "4", name: "Daniel Kim", email: "daniel.kim@acme.com", role: "Learner", department: "Product", status: "Active", lastActive: "1d ago", avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=128&auto=format&fit=crop" },
    { id: "5", name: "Lisa Chen", email: "lisa.chen@acme.com", role: "Learner", department: "Marketing", status: "Active", lastActive: "2d ago", avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=128&auto=format&fit=crop" },
  ],
  supportTickets: [
    { id: "#SUP-1042", subject: "Increase seat allocation", category: "Seats", status: "Pending", created: "2h ago" },
    { id: "#SUP-1041", subject: "SSO configuration help", category: "Access", status: "In Progress", created: "5h ago" },
    { id: "#SUP-1040", subject: "Custom domain setup", category: "Technical", status: "Resolved", created: "1d ago" },
    { id: "#SUP-1038", subject: "Reporting access request", category: "Reports", status: "In Progress", created: "2d ago" },
    { id: "#SUP-1035", subject: "Unable to invite users", category: "Account", status: "Resolved", created: "3d ago" },
  ],
};

const organizationDetails: Record<string, OrganizationDetail> = {
  "1": acmeCorp,
};

export function getOrganizationDetail(id: string): OrganizationDetail {
  return organizationDetails[id] ?? acmeCorp;
}
