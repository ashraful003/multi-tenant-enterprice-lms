import {
  Home,
  Building2,
  CirclePlus,
  Users,
  Palette,
  Server,
  PlaySquare,
  BarChart3,
  Headset,
  FileText,
  Receipt,
  Settings,
  Bell,
} from "lucide-react";
import type { NavItem } from "./nav";

export const platformNav: NavItem[] = [
  { label: "Dashboard", href: "/platform-admin", icon: Home, exact: true },
  { label: "Organizations", href: "/platform-admin/organizations", icon: Building2, exact: true },
  { label: "Add Organization", href: "/platform-admin/organizations/new", icon: CirclePlus },
  { label: "Seat Management", href: "/platform-admin/seats", icon: Users },
  { label: "Tenant Branding", href: "/platform-admin/branding", icon: Palette },
  { label: "User Overview", href: "/platform-admin/users", icon: Users },
  { label: "Infrastructure Health", href: "/platform-admin/infrastructure", icon: Server },
  { label: "Transcoding Queue", href: "/platform-admin/transcoding", icon: PlaySquare },
  { label: "Global Reports", href: "/platform-admin/reports", icon: BarChart3 },
  { label: "Support Sessions", href: "/platform-admin/support", icon: Headset },
  { label: "Audit Logs", href: "/platform-admin/audit-logs", icon: FileText },
  { label: "Billing & Revenue", href: "/platform-admin/billing", icon: Receipt },
  { label: "Notifications", href: "/notifications", icon: Bell, badge: 3 },
  { label: "Settings", href: "/platform-admin/settings", icon: Settings, exact: true },
];
