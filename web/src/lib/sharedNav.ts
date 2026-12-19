import {
  Home,
  CheckSquare,
  BookOpen,
  FileText,
  FilePen,
  Trophy,
  Bell,
  Mail,
  UserCircle2,
  Settings,
  HelpCircle,
  Users,
  PlusSquare,
  Image as ImageIcon,
  Video,
  ClipboardList,
  BarChart3,
  Award,
} from "lucide-react";
import type { NavItem } from "./nav";

const accountNav: NavItem[] = [
  { label: "Notifications", href: "/notifications", icon: Bell, badge: 3 },
  { label: "Messages", href: "/learn/messages", icon: Mail },
  { label: "My Profile", href: "/profile", icon: UserCircle2 },
  { label: "Account Settings", href: "/account-settings", icon: Settings },
  { label: "Help & Support", href: "/help", icon: HelpCircle },
];

export const learnerNav: NavItem[] = [
  { label: "Dashboard", href: "/learn", icon: Home, exact: true },
  { label: "My Tasks", href: "/learn/tasks", icon: CheckSquare },
  { label: "My Training", href: "/learn/training", icon: CheckSquare },
  { label: "My Courses", href: "/learn/courses", icon: BookOpen },
  { label: "My Assignments", href: "/learn/assignments", icon: FileText },
  { label: "My Exams", href: "/learn/exams", icon: FilePen },
  { label: "My Certificates", href: "/learn/certificates", icon: Trophy },
  ...accountNav,
];

export const trainerNav: NavItem[] = [
  { label: "Dashboard", href: "/studio", icon: Home, exact: true },
  { label: "My Courses", href: "/studio/courses", icon: BookOpen },
  { label: "Create Course", href: "/studio/courses/new", icon: PlusSquare },
  { label: "Training Studio", href: "/studio/training", icon: Video },
  { label: "Grading Queue", href: "/studio/grading-queue", icon: CheckSquare },
  { label: "Course Builder", href: "/studio/builder", icon: Users },
  { label: "Media Library", href: "/studio/media", icon: ImageIcon },
  { label: "Live Sessions", href: "/studio/live-sessions", icon: Video },
  { label: "Assignments", href: "/studio/assignments", icon: ClipboardList },
  { label: "Assessments", href: "/studio/assessments", icon: FilePen },
  { label: "Learners", href: "/studio/learners", icon: Users },
  { label: "Performance", href: "/studio/performance", icon: BarChart3 },
  { label: "Certificates", href: "/studio/certificates", icon: Award },
  { label: "Messages", href: "/studio/messages", icon: Mail },
  { label: "Notifications", href: "/notifications", icon: Bell, badge: 3 },
  { label: "Settings", href: "/account-settings", icon: Settings },
];
