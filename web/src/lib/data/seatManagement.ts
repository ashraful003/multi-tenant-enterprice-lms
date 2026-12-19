import type { StatusTone } from "@/lib/types";
import type { PlanTier } from "@/components/common/PlanBadge";
import type { LegendDatum } from "@/lib/types";

export const seatManagementStats = {
  totalAllocatedSeats: { value: "12,500", helperText: "+12%", note: "Across 7 organizations" },
  activeLearners: { value: "9,230", helperText: "+8%", note: "73.8% utilization rate" },
  availableSeats: { value: "3,270", note: "26.2% remaining" },
  expiringPlans: { value: "2", helperText: "+1", note: "Within 30 days" },
  monthlyRevenue: { value: "$24,500", helperText: "+6%", note: "From active contracts" },
};

export interface OrgSeatAllocation {
  id: string;
  code: string;
  name: string;
  plan: PlanTier;
  purchasedSeats: number;
  activeUsers: number;
  availableSeats: number;
  utilization: number;
  renewalDate: string;
  autoRenew: boolean;
}

export const orgSeatAllocations: OrgSeatAllocation[] = [
  { id: "1", code: "AC", name: "Acme Corp", plan: "Enterprise", purchasedSeats: 2000, activeUsers: 1650, availableSeats: 350, utilization: 83, renewalDate: "Dec 15, 2025", autoRenew: true },
  { id: "2", code: "GT", name: "GlobalTech", plan: "Business", purchasedSeats: 1500, activeUsers: 1120, availableSeats: 380, utilization: 75, renewalDate: "Oct 22, 2025", autoRenew: true },
  { id: "3", code: "IS", name: "InnovateSoft", plan: "Professional", purchasedSeats: 1000, activeUsers: 620, availableSeats: 380, utilization: 62, renewalDate: "Jan 10, 2026", autoRenew: true },
  { id: "4", code: "BL", name: "BrightLearn", plan: "Business", purchasedSeats: 2500, activeUsers: 2050, availableSeats: 450, utilization: 82, renewalDate: "Nov 05, 2025", autoRenew: false },
  { id: "5", code: "NL", name: "NextStep Ltd.", plan: "Professional", purchasedSeats: 1000, activeUsers: 680, availableSeats: 320, utilization: 68, renewalDate: "Feb 28, 2026", autoRenew: true },
  { id: "6", code: "CW", name: "CareWell Health", plan: "Enterprise", purchasedSeats: 2000, activeUsers: 1480, availableSeats: 520, utilization: 74, renewalDate: "Nov 30, 2025", autoRenew: true },
  { id: "7", code: "AM", name: "Apex Manufacturing", plan: "Starter", purchasedSeats: 500, activeUsers: 330, availableSeats: 170, utilization: 66, renewalDate: "Mar 12, 2026", autoRenew: false },
];

export const seatAllocationOverview: LegendDatum[] = [
  { id: "active-learners", label: "Active Learners", value: 9230, percent: 73.8, color: "#2563eb" },
  { id: "available-seats", label: "Available Seats", value: 3270, percent: 26.2, color: "#93c5fd" },
];

export type RequestStatus = "Pending" | "Under Review";
export const requestStatusTone: Record<RequestStatus, StatusTone> = {
  Pending: "warning",
  "Under Review": "info",
};

export interface UpgradeRequest {
  id: string;
  code: string;
  name: string;
  detail: string;
  status: RequestStatus;
  meta: string;
}

export const upgradeRequests: UpgradeRequest[] = [
  { id: "1", code: "GT", name: "GlobalTech", detail: "+500 seats", status: "Pending", meta: "2 days ago" },
  { id: "2", code: "BL", name: "BrightLearn", detail: "Upgrade to Enterprise", status: "Pending", meta: "3 days ago" },
  { id: "3", code: "NL", name: "NextStep Ltd.", detail: "+200 seats", status: "Under Review", meta: "5 days ago" },
];

export type RenewalUrgency = "Urgent" | "Upcoming" | "Scheduled";
export const renewalUrgencyTone: Record<RenewalUrgency, StatusTone> = {
  Urgent: "danger",
  Upcoming: "warning",
  Scheduled: "info",
};

export interface RenewalAlert {
  id: string;
  code: string;
  name: string;
  detail: string;
  urgency: RenewalUrgency;
  date: string;
  /** day the last renewal reminder went out (e.g. "Oct 05, 2026") */
  lastReminder?: string;
}

export const renewalAlerts: RenewalAlert[] = [
  { id: "1", code: "GT", name: "GlobalTech", detail: "Plan renews in 12 days", urgency: "Urgent", date: "Oct 22, 2025" },
  { id: "2", code: "AC", name: "Acme Corp", detail: "Plan renews in 45 days", urgency: "Upcoming", date: "Dec 15, 2025" },
  { id: "3", code: "CW", name: "CareWell Health", detail: "Plan renews in 62 days", urgency: "Scheduled", date: "Nov 30, 2025" },
];

export type AdjustmentAction = "Added Seats" | "Reduced Seats" | "Plan Upgrade";
export const adjustmentActionTone: Record<AdjustmentAction, string> = {
  "Added Seats": "bg-emerald-500",
  "Reduced Seats": "bg-rose-500",
  "Plan Upgrade": "bg-blue-500",
};

export interface SeatAdjustment {
  id: string;
  dateTime: string;
  organization: string;
  action: AdjustmentAction;
  details: string;
  changedBy: string;
  reason: string;
}

export const seatAdjustmentHistory: SeatAdjustment[] = [
  { id: "1", dateTime: "Oct 10, 2025 14:22", organization: "BrightLearn", action: "Added Seats", details: "+300 seats (2,200 → 2,500)", changedBy: "Platform Admin", reason: "Business growth" },
  { id: "2", dateTime: "Oct 08, 2025 10:15", organization: "InnovateSoft", action: "Reduced Seats", details: "-100 seats (1,100 → 1,000)", changedBy: "Platform Admin", reason: "Contract adjustment" },
  { id: "3", dateTime: "Oct 05, 2025 16:40", organization: "GlobalTech", action: "Plan Upgrade", details: "Business → Enterprise", changedBy: "Platform Admin", reason: "Upgrade request approved" },
  { id: "4", dateTime: "Oct 01, 2025 11:30", organization: "NextStep Ltd.", action: "Added Seats", details: "+200 seats (800 → 1,000)", changedBy: "Platform Admin", reason: "New department" },
];
