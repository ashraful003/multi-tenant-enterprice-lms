import type { LucideIcon } from "lucide-react";
import { Card, CardHeader, ViewAllLink } from "@/components/common/Card";
import { Avatar } from "@/components/common/Avatar";
import { Badge } from "@/components/common/Badge";
import { cn } from "@/lib/utils";
import type { StatusTone } from "@/lib/types";

export interface FeedItem {
  id: string;
  title: string;
  subtitle?: string;
  meta?: string;
  value?: string;
  avatarName?: string;
  icon?: LucideIcon;
  iconTone?: StatusTone;
  badge?: { label: string; tone: StatusTone };
}

const iconToneStyles: Record<StatusTone, string> = {
  success: "bg-emerald-50 text-emerald-600",
  warning: "bg-amber-50 text-amber-600",
  danger: "bg-rose-50 text-rose-600",
  info: "bg-blue-50 text-blue-600",
  neutral: "bg-slate-100 text-slate-500",
};

interface FeedCardProps {
  title: string;
  items: FeedItem[];
  showViewAll?: boolean;
}

export function FeedCard({ title, items, showViewAll = true }: FeedCardProps) {
  return (
    <Card>
      <CardHeader title={title} action={showViewAll && <ViewAllLink />} />
      <ul className="space-y-4">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.id} className="flex items-start gap-3">
              {Icon ? (
                <span
                  className={cn(
                    "flex h-9 w-9 flex-none items-center justify-center rounded-full",
                    iconToneStyles[item.iconTone ?? "info"],
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
              ) : (
                <Avatar name={item.avatarName ?? item.title} size="sm" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink-900">{item.title}</p>
                {item.subtitle && <p className="truncate text-xs text-slate-500">{item.subtitle}</p>}
              </div>
              <div className="flex flex-none flex-col items-end gap-1.5">
                {item.value && <span className="text-sm font-semibold text-ink-900">{item.value}</span>}
                {item.badge && <Badge label={item.badge.label} tone={item.badge.tone} withDot={false} />}
                {item.meta && <span className="text-xs text-slate-400">{item.meta}</span>}
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
