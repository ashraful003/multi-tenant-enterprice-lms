"use client";

import type { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { MinimalHeader } from "./MinimalHeader";

// Same organization sidebar as the Dashboard / Employees screens, so opening
// Training Programs from the sidebar keeps the navigation unchanged.
export function TrainingProgramsShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen bg-[#f6f8fc]">
      <Sidebar mobileOpen={false} onClose={() => {}} navVariant="org" footer={["People develop people. Together.", "Learn · Grow · Perform"]} />
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <MinimalHeader />
        <main className="flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
          <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-5">{children}</div>
        </main>
        <footer className="border-t border-slate-100 px-4 py-4 text-center text-sm text-slate-400 sm:px-6">
          © 2024 Proshikhon. All rights reserved.
        </footer>
      </div>
    </div>
  );
}
