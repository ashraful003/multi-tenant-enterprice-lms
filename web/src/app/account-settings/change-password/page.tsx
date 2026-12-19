"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { SharedShell } from "@/components/layout/SharedShell";
import { LearnerPageHeader } from "@/components/layout/learner/LearnerPageHeader";
import { BulbSolid, ExternalLinkSolid, LockSolid, QuestionSolid, ShieldSolid } from "@/components/layout/learner/LearnerIcons";
import { PasswordRulesList } from "@/components/shared/PasswordRulesList";
import { IconInput } from "@/components/common/IconInput";
import { useSession } from "@/components/providers/SessionProvider";
import { changePassword } from "@/lib/accounts";
import { isStrongPassword } from "@/lib/password";
import { roleHome } from "@/lib/session";
import { cn } from "@/lib/utils";

const NAVY = "text-[#0d1b52]";

const tips = [
  "Use a combination of letters, numbers, and special characters.",
  "Avoid using personal information (e.g. your name or date of birth).",
  "Don't reuse passwords from other websites.",
  "Change your password regularly.",
  "Keep your password confidential.",
];

export default function ChangePasswordPage() {
  const { user, signIn } = useSession();
  const router = useRouter();
  /** signed in with a temporary password: changing it is required before anything else */
  const [required, setRequired] = useState(false);
  useEffect(() => setRequired(new URLSearchParams(window.location.search).get("required") === "1"), []);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function reset() {
    setCurrent("");
    setNext("");
    setConfirm("");
    setError(null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSuccess(false);
    if (!current) return setError("Please enter your current password.");
    if (!isStrongPassword(next)) return setError("Your new password doesn't meet all the requirements.");
    if (next === current) return setError("Choose a password you haven't used before.");
    if (next !== confirm) return setError("New password and confirmation don't match.");

    setSubmitting(true);
    const saved = await changePassword(user.email, current, next);
    setSubmitting(false);
    if (!saved.ok) return setError(saved.message);
    reset();
    setSuccess(true);
    // the server issued a fresh session (other devices were signed out)
    if (saved.user) signIn(saved.user.role, saved.user);
    if (required && saved.user) router.push(roleHome[saved.user.role]);
  }

  return (
    <SharedShell>
      <LearnerPageHeader
        parent={{ label: "Account Settings", href: "/account-settings" }}
        title="Change Password"
        description="Update your password to keep your account secure."
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_462px]">
        <section className="rounded-lg border border-[#e3e9f5] bg-white px-6 py-6 shadow-[0_1px_3px_rgba(13,27,82,0.05)] sm:px-9">
          <div className="flex items-center gap-7">
            <span className="flex h-[98px] w-[98px] flex-none items-center justify-center rounded-full bg-[#e6effd] text-[#1a5cff]">
              <LockSolid className="h-11 w-11" cutout="#e6effd" />
            </span>
            <div>
              <h2 className={cn("text-2xl font-bold", NAVY)}>Set a New Password</h2>
              <p className="mt-1.5 text-base text-[#4b5a7a]">Choose a strong password that you haven&apos;t used before.</p>
            </div>
          </div>

          {required && !success && (
            <p role="alert" className="mt-6 flex items-start gap-2 rounded-md bg-amber-50 px-4 py-3 text-[15px] font-medium text-amber-800">
              <AlertCircle className="mt-0.5 h-5 w-5 flex-none" />
              You signed in with a temporary password. Set your own password to continue. Your current password is the temporary one you used to sign in.
            </p>
          )}

          {success && (
            <p role="status" className="mt-6 flex items-center gap-2 rounded-md bg-emerald-50 px-4 py-3 text-[15px] font-medium text-emerald-700">
              <CheckCircle2 className="h-5 w-5 flex-none" />
              Password changed successfully. You have been signed out on every other device.
            </p>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
            <PasswordField
              id="current-password"
              label="Current Password"
              placeholder="Enter your current password"
              value={current}
              onChange={setCurrent}
              autoComplete="current-password"
            />
            <PasswordField
              id="new-password"
              label="New Password"
              placeholder="Enter your new password"
              value={next}
              onChange={setNext}
              autoComplete="new-password"
            />
            <PasswordField
              id="confirm-password"
              label="Confirm New Password"
              placeholder="Confirm your new password"
              value={confirm}
              onChange={setConfirm}
              autoComplete="new-password"
              invalid={confirm.length > 0 && confirm !== next}
            />

            <PasswordRulesList value={next} />

            {error && (
              <p role="alert" className="flex items-center gap-2 rounded-md bg-rose-50 px-4 py-2.5 text-sm text-rose-600">
                <AlertCircle className="h-4 w-4 flex-none" />
                {error}
              </p>
            )}

            <div className="flex flex-wrap gap-4 pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="flex h-14 min-w-[264px] items-center justify-center gap-2 rounded-md bg-[#1a5cff] px-10 text-lg font-medium text-white hover:bg-[#1450e6] disabled:opacity-70"
              >
                {submitting && <Loader2 className="h-5 w-5 animate-spin" />}
                Update Password
              </button>
              <Link
                href="/account-settings"
                className="flex h-14 min-w-[162px] items-center justify-center rounded-md border border-[#1a5cff] px-10 text-lg font-medium text-[#1a5cff] hover:bg-[#eef3ff]"
              >
                Cancel
              </Link>
            </div>
          </form>
        </section>

        <aside className="flex flex-col gap-5">
          <InfoCard icon={<ShieldSolid className="h-7 w-7" cutout="#1a5cff" />} title="Why Change Your Password?">
            <p className="text-base leading-relaxed text-[#4b5a7a]">
              A strong password helps protect your account from unauthorized access and keeps your learning data safe.
            </p>
          </InfoCard>

          <InfoCard icon={<BulbSolid className="h-7 w-7" cutout="#1a5cff" />} title="Password Tips">
            <ul className="space-y-2 text-base leading-snug text-[#3d4b6b]">
              {tips.map((tip) => (
                <li key={tip} className="flex gap-3">
                  <span className="mt-[7px] h-0 w-0 flex-none border-y-[4px] border-l-[6px] border-y-transparent border-l-[#3d4b6b]" />
                  {tip}
                </li>
              ))}
            </ul>
          </InfoCard>

          <InfoCard
            icon={<QuestionSolid className="h-7 w-7" cutout="#1a5cff" />}
            title="Need Help?"
            below={
              <Link
                href="/help"
                className="flex h-12 items-center justify-center gap-3 rounded-md border border-[#1a5cff] text-base font-medium text-[#1a5cff] hover:bg-[#eef3ff]"
              >
                <ExternalLinkSolid className="h-5 w-5" />
                Go to Help &amp; Support
              </Link>
            }
          >
            <p className="text-base leading-relaxed text-[#4b5a7a]">If you&apos;re having trouble changing your password, our support team is here to help.</p>
          </InfoCard>
        </aside>
      </div>
    </SharedShell>
  );
}

function InfoCard({ icon, title, below, children }: { icon: ReactNode; title: string; below?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-[#e3e9f5] bg-white px-6 py-5 shadow-[0_1px_3px_rgba(13,27,82,0.05)]">
      <div className="flex gap-5">
        <span className="flex h-14 w-14 flex-none items-center justify-center rounded-full bg-[#1a5cff] text-white">{icon}</span>
        <div className="min-w-0 flex-1 pt-1">
          <h3 className={cn("text-[22px] font-bold leading-tight", NAVY)}>{title}</h3>
          <div className="mt-2.5">{children}</div>
        </div>
      </div>
      {below && <div className="mt-4">{below}</div>}
    </section>
  );
}

function PasswordField({
  id,
  label,
  placeholder,
  value,
  onChange,
  autoComplete,
  invalid,
}: {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  invalid?: boolean;
}) {
  return (
    <div>
      <label htmlFor={id} className={cn("mb-2 block text-base font-medium", NAVY)}>
        {label}
      </label>
      <IconInput
        id={id}
        icon={Lock}
        revealable
        concealedIcon="eye-off"
        placeholder={placeholder}
        value={value}
        invalid={invalid}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        className="h-[52px] text-base"
      />
    </div>
  );
}
