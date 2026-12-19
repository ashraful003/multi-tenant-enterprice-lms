import type { Metadata } from "next";
import { ToastProvider } from "@/components/learner/kit";
import { LiveRefresh } from "@/components/common/LiveRefresh";

export const metadata: Metadata = { title: "Proshikhon | Learner Web" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      {children}
      <LiveRefresh />
    </ToastProvider>
  );
}
