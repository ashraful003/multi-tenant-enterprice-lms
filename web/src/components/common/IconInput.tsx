"use client";

import { useState, type InputHTMLAttributes } from "react";
import type { LucideIcon } from "lucide-react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

interface IconInputProps extends InputHTMLAttributes<HTMLInputElement> {
  icon: LucideIcon;
  revealable?: boolean;
  invalid?: boolean;
  concealedIcon?: "eye" | "eye-off";
}

export function IconInput({ icon: Icon, revealable, invalid, concealedIcon = "eye", className, type, ...props }: IconInputProps) {
  const [visible, setVisible] = useState(false);
  const inputType = revealable ? (visible ? "text" : "password") : type;

  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
      <input
        type={inputType}
        aria-invalid={invalid || undefined}
        className={cn(
          "h-12 w-full rounded-lg border bg-white pl-11 text-sm text-slate-700 placeholder:text-slate-400",
          "focus:outline-none focus:ring-2",
          invalid
            ? "border-rose-300 focus:border-rose-400 focus:ring-rose-100"
            : "border-[#d9e2f0] focus:border-brand-400 focus:ring-brand-100",
          revealable ? "pr-11" : "pr-3.5",
          className,
        )}
        {...props}
      />
      {revealable && (
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute right-3.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center text-slate-400 hover:text-slate-600"
          aria-label={visible ? "Hide password" : "Show password"}
        >
          {(visible ? concealedIcon === "eye" : concealedIcon === "eye-off") ? (
            <EyeOff className="h-[18px] w-[18px]" />
          ) : (
            <Eye className="h-[18px] w-[18px]" />
          )}
        </button>
      )}
    </div>
  );
}
