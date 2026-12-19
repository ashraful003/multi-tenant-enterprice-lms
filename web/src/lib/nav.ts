import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Users,
  Building2,
  ClipboardList,
  BookOpen,
  GraduationCap,
  CalendarDays,
  FileCheck2,
  Award,
  ShieldCheck,
  MessageSquareText,
  BarChart4,
  BarChart3,
  UserPlus2,
  GitBranch,
  Calendar,
  CheckSquare,
  Wallet,
  Handshake,
  Megaphone,
  Lock,
  Armchair,
  Settings,
  Library,
  Bell,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: number;
  exact?: boolean;
}

export const primaryNav: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Employees", href: "/employees", icon: Users },
  { label: "Departments", href: "/departments", icon: Building2 },
  { label: "Job Roles", href: "/job-roles", icon: GitBranch },
  { label: "Learning Plans", href: "/learning-plans", icon: ClipboardList },
  { label: "Training Programs", href: "/training-programs", icon: Library },
  { label: "Courses", href: "/courses", icon: BookOpen },
  { label: "Trainers", href: "/trainers", icon: GraduationCap },
  { label: "Sessions", href: "/sessions", icon: CalendarDays },
  { label: "Assessments", href: "/assessments", icon: FileCheck2 },
  { label: "Certificates", href: "/certificates", icon: Award },
  { label: "Compliance", href: "/compliance", icon: ShieldCheck },
  { label: "Feedback", href: "/feedback", icon: MessageSquareText },
  { label: "Skills & Competencies", href: "/skills", icon: BarChart4 },
  { label: "Career Development", href: "/career-development", icon: GitBranch },
  { label: "Enrollments", href: "/enrollments", icon: UserPlus2 },
  { label: "Calendar", href: "/calendar", icon: Calendar },
  { label: "Budget & Spend", href: "/budget", icon: Wallet },
  { label: "Vendors", href: "/vendors", icon: Handshake },
  { label: "Approvals", href: "/approvals", icon: CheckSquare },
  { label: "Reports", href: "/reports", icon: BarChart3 },
  { label: "Seats", href: "/seats", icon: Armchair },
  { label: "Announcements", href: "/announcements", icon: Megaphone },
  { label: "Roles & Access", href: "/roles-access", icon: Lock },
  { label: "Notifications", href: "/notifications", icon: Bell },
  { label: "Settings", href: "/settings", icon: Settings },
];

export const standardOrgNav: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Employees", href: "/employees", icon: Users },
  { label: "Departments", href: "/departments", icon: Building2 },
  { label: "Job Roles", href: "/job-roles", icon: GitBranch },
  { label: "Learning Plans", href: "/learning-plans", icon: ClipboardList },
  { label: "Courses", href: "/courses", icon: BookOpen },
  { label: "Trainers", href: "/trainers", icon: GraduationCap },
  { label: "Sessions", href: "/sessions", icon: CalendarDays },
  { label: "Assessments", href: "/assessments", icon: FileCheck2 },
  { label: "Certificates", href: "/certificates", icon: Award },
  { label: "Reports", href: "/reports", icon: BarChart3 },
  { label: "Announcements", href: "/announcements", icon: Megaphone },
  { label: "Notifications", href: "/notifications", icon: Bell },
  { label: "Settings", href: "/settings", icon: Settings },
];

export const enrollmentsNav: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Employees", href: "/employees", icon: Users },
  { label: "Departments", href: "/departments", icon: Building2 },
  { label: "Job Roles", href: "/job-roles", icon: GitBranch },
  { label: "Learning Plans", href: "/learning-plans", icon: ClipboardList },
  { label: "Courses", href: "/courses", icon: BookOpen },
  { label: "Trainers", href: "/trainers", icon: GraduationCap },
  { label: "Sessions", href: "/sessions", icon: CalendarDays },
  { label: "Assessments", href: "/assessments", icon: FileCheck2 },
  { label: "Certificates", href: "/certificates", icon: Award },
  { label: "Compliance", href: "/compliance", icon: ShieldCheck },
  { label: "Feedback", href: "/feedback", icon: MessageSquareText },
  { label: "Skills & Competencies", href: "/skills", icon: BarChart4 },
  { label: "Enrollments", href: "/enrollments", icon: UserPlus2 },
  { label: "Reports", href: "/reports", icon: BarChart3 },
  { label: "Announcements", href: "/announcements", icon: Megaphone },
  { label: "Notifications", href: "/notifications", icon: Bell },
  { label: "Settings", href: "/settings", icon: Settings },
];
