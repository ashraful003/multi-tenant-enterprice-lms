"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

interface ToggleProps {
  checked?: boolean;
  defaultChecked?: boolean;
  label?: string;
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
}

export function Toggle({ checked: controlledChecked, defaultChecked = false, label, onChange, disabled }: ToggleProps) {
  const isControlled = controlledChecked !== undefined;
  const [internalChecked, setInternalChecked] = useState(defaultChecked);
  const checked = isControlled ? controlledChecked : internalChecked;

  function toggle() {
    if (disabled) return;
    const next = !checked;
    if (!isControlled) {
      setInternalChecked(next);
    }
    onChange?.(next);
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={toggle}
      className={cn(
        "relative h-6 w-11 flex-none rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
        checked ? "bg-brand-600" : "bg-slate-200",
      )}
    >
      <span
        className={cn(
          "absolute left-0 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform",
          checked ? "translate-x-[22px]" : "translate-x-0.5",
        )}
      />
    </button>
  );
}
