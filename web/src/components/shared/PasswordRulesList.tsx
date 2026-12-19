import { passwordRules } from "@/lib/password";
import { cn } from "@/lib/utils";

function RuleMark({ passed }: { passed: boolean }) {
  return passed ? (
    <svg viewBox="0 0 20 20" className="h-[18px] w-[18px] flex-none" aria-hidden="true">
      <circle cx="10" cy="10" r="10" fill="#22b566" />
      <path d="M5.8 10.3 L 8.7 13.1 L 14.3 7.3" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ) : (
    <svg viewBox="0 0 20 20" className="h-[18px] w-[18px] flex-none" aria-hidden="true">
      <circle cx="10" cy="10" r="9" fill="none" stroke="#cbd5e1" strokeWidth="1.6" />
    </svg>
  );
}

export function PasswordRulesList({ value }: { value: string }) {
  return (
    <div className="rounded-lg bg-[#eef4fd] px-5 py-4">
      <p className="text-sm font-semibold text-[#1f63e6]">Your password must:</p>
      <ul className="mt-2.5 space-y-2">
        {passwordRules.map((rule) => {
          const passed = rule.test(value);
          return (
            <li key={rule.id} className="flex items-center gap-2.5 text-sm">
              <RuleMark passed={passed} />
              <span className={cn(passed ? "text-[#2b3a67]" : "text-slate-500")}>{rule.label}</span>
              <span className="sr-only">{passed ? "(met)" : "(not met)"}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
