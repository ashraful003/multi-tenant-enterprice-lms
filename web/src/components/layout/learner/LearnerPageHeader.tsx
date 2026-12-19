"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { useSession } from "@/components/providers/SessionProvider";

export function LearnerPageHeader({
  title,
  description,
  action,
  parent,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  parent?: { label: string; href: string };
}) {
  const { role } = useSession();
  const home = role === "trainer" ? { label: "TrainerStudio", href: "/studio" } : { label: "LearnerWeb", href: "/learn" };
  const first = parent ?? home;

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <nav aria-label="Breadcrumb" className="flex items-center gap-3 text-[15px] font-medium text-[#1f3a9f]">
          <Link href={first.href} className="hover:underline">
            {first.label}
          </Link>
          <ChevronRight className="h-4 w-4" />
          <span aria-current="page">{title}</span>
        </nav>
        <h1 className="mt-3 text-[32px] font-extrabold leading-tight tracking-tight text-[#0d1b52]">{title}</h1>
        <p className="mt-1 text-base text-[#4b5a7a]">{description}</p>
      </div>
      {action && <div className="flex-none self-start sm:mt-9">{action}</div>}
    </div>
  );
}
