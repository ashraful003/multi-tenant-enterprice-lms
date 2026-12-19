import type { Metadata } from "next";
import { Wrench, CheckCircle2, Loader2, Clock } from "lucide-react";
import { SystemStatusPage } from "@/components/shared/SystemStatusPage";

export const metadata: Metadata = { title: "Proshikhon | System Maintenance" };

const services = [
  { name: "Web & Mobile Apps", state: "maintenance" },
  { name: "Database", state: "maintenance" },
  { name: "Video & Media Service", state: "operational" },
  { name: "Notifications (Email / SMS / Push)", state: "operational" },
] as const;

export default function MaintenancePage() {
  return (
    <SystemStatusPage
      icon={Wrench}
      tone="amber"
      title="System Maintenance"
      message={
        <>
          We&apos;re currently performing scheduled maintenance.
          <br />
          Please try again later.
        </>
      }
      actions={[{ label: "Try Again", href: "/", primary: true }]}
    >
      <div className="mx-auto mt-6 max-w-md rounded-xl border border-slate-100 bg-white p-4 text-left shadow-card">
        <p className="flex items-center gap-2 text-sm font-medium text-ink-900">
          <Clock className="h-4 w-4 text-amber-500" />
          Sep 30, 2026 · 2:00 AM – 5:00 AM (BST)
        </p>
        <ul className="mt-3 space-y-2 text-sm">
          {services.map((service) => (
            <li key={service.name} className="flex items-center justify-between gap-3">
              <span className="text-slate-600">{service.name}</span>
              {service.state === "operational" ? (
                <span className="flex items-center gap-1.5 text-emerald-600">
                  <CheckCircle2 className="h-4 w-4" />
                  Operational
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-amber-600">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Maintenance
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </SystemStatusPage>
  );
}
