import Link from "next/link";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { HelpCircle, ExternalLink, FileText, FileSpreadsheet, FileCode2, Presentation, PlayCircle, Music, Image as ImageIcon } from "lucide-react";
import { Card } from "@/components/common/Card";
import type { MediaKind } from "@/lib/data/mediaFiles";
import { cn } from "@/lib/utils";

export function NeedHelpCard({ text = "If you have any questions, we're here to help!" }: { text?: string }) {
  return (
    <Card>
      <div className="flex gap-3">
        <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-brand-600 text-white">
          <HelpCircle className="h-5 w-5" />
        </span>
        <div>
          <h3 className="font-semibold text-ink-900">Need Help?</h3>
          <p className="mt-1 text-sm text-slate-500">{text}</p>
        </div>
      </div>
      <Link
        href="/help"
        className="mt-4 flex h-10 items-center justify-center gap-2 rounded-lg border border-brand-200 text-sm font-medium text-brand-700 hover:bg-brand-50"
      >
        <ExternalLink className="h-4 w-4" />
        Go to Help &amp; Support
      </Link>
    </Card>
  );
}

export function IconSectionCard({
  icon: Icon,
  title,
  subtitle,
  action,
  children,
  className,
}: {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <Card className={className}>
      <div className="flex flex-col gap-4 sm:flex-row">
        <span className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <Icon className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-ink-900">{title}</h2>
              {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
            </div>
            {action}
          </div>
          {children && <div className="mt-4">{children}</div>}
        </div>
      </div>
    </Card>
  );
}

const fileKindStyles: Record<MediaKind, { icon: LucideIcon; tone: string }> = {
  pdf: { icon: FileText, tone: "bg-rose-50 text-rose-600" },
  slides: { icon: Presentation, tone: "bg-blue-50 text-blue-600" },
  video: { icon: PlayCircle, tone: "bg-violet-50 text-violet-600" },
  audio: { icon: Music, tone: "bg-amber-50 text-amber-600" },
  image: { icon: ImageIcon, tone: "bg-cyan-50 text-cyan-600" },
  notebook: { icon: FileCode2, tone: "bg-blue-50 text-blue-600" },
  spreadsheet: { icon: FileSpreadsheet, tone: "bg-emerald-50 text-emerald-600" },
};

export function FileKindIcon({ kind, size = "md" }: { kind: MediaKind; size?: "md" | "lg" }) {
  const { icon: Icon, tone } = fileKindStyles[kind];
  return (
    <span
      className={cn(
        "flex flex-none items-center justify-center rounded-lg",
        tone,
        size === "lg" ? "h-14 w-14" : "h-10 w-10",
      )}
    >
      <Icon className={size === "lg" ? "h-7 w-7" : "h-5 w-5"} />
    </span>
  );
}

export function ProgressRing({
  value,
  size = 120,
  stroke = 12,
  color = "#16a34a",
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = (Math.min(100, Math.max(0, value)) / 100) * circumference;
  return (
    <div className="relative flex-none" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#e2e8f0" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference - dash}`}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-2xl font-bold text-ink-900">{value}%</span>
    </div>
  );
}
