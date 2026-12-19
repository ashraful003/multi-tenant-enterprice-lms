import { cn } from "@/lib/utils";

export type PlanTier = "Enterprise" | "Business" | "Growth" | "Professional" | "Starter" | "Team" | "Custom";

const planStyles: Record<PlanTier, string> = {
  Enterprise: "bg-violet-50 text-violet-600",
  Business: "bg-blue-50 text-blue-600",
  Growth: "bg-emerald-50 text-emerald-600",
  Professional: "bg-emerald-50 text-emerald-600",
  Starter: "bg-amber-50 text-amber-600",
  Team: "bg-blue-50 text-blue-600",
  Custom: "bg-rose-50 text-rose-600",
};

export function PlanBadge({ plan, className }: { plan: PlanTier; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap", planStyles[plan], className)}>
      {plan}
    </span>
  );
}
