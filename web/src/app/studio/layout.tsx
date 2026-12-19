import type { Metadata } from "next";
import { Mr_Dafoe } from "next/font/google";
import { ToastProvider } from "@/components/learner/kit";
import { LiveRefresh } from "@/components/common/LiveRefresh";

export const metadata: Metadata = { title: "Proshikhon | Trainer Studio" };

/** Handwriting face used for every instructor's certificate signature, so all signatures share one style. */
const signature = Mr_Dafoe({ weight: "400", subsets: ["latin"], variable: "--font-signature", display: "swap" });

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className={signature.variable}>
      <ToastProvider>
        {children}
        <LiveRefresh />
      </ToastProvider>
    </div>
  );
}
