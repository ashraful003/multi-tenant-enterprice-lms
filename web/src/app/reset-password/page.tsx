"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, AlertCircle, Loader2 } from "lucide-react";
import { AccentWord, AuthCardIcon, AuthLayout, type AuthFeature } from "@/components/auth/AuthLayout";
import { LockIcon, PeopleIcon, ShieldArrowIcon } from "@/components/auth/FilledIcons";
import { IconInput } from "@/components/common/IconInput";
import { PasswordRulesList } from "@/components/shared/PasswordRulesList";
import Link from "next/link";
import { checkResetLink, resetPassword } from "@/lib/accounts";
import { isStrongPassword } from "@/lib/password";

const features: AuthFeature[] = [
  { icon: ShieldArrowIcon, tone: "bg-[#dfeafc] text-[#1f63e6]", title: "Keep Your Account Safe", description: "Use a strong and unique password." },
  { icon: LockIcon, tone: "bg-[#dcf5e7] text-[#22b566]", title: "Protect Your Data", description: "Prevent unauthorized access." },
  { icon: PeopleIcon, tone: "bg-[#ece6fb] text-[#7c3aed]", title: "Continue Learning", description: "Get back to your courses in no time." },
];

export default function ResetPasswordPage() {
  return (
    <AuthLayout
      backLink={{ href: "/login", label: "Back to Login" }}
      heading={
        <>
          Create a
          <br />
          <AccentWord>New Password</AccentWord>
        </>
      }
      description="Set a strong password to keep your account safe and secure."
      artwork={{ src: "/images/auth-learner.png", alt: "Learner studying on a laptop", width: 1786, height: 881 }}
      features={features}
    >
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </AuthLayout>
  );
}

function ResetPasswordForm() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const [link, setLink] = useState<{ state: "checking" } | { state: "valid"; email: string } | { state: "invalid"; message: string }>({ state: "checking" });
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // only a valid one-time link (from the reset email) may set a new password
  useEffect(() => {
    if (!token) {
      setLink({ state: "invalid", message: "Open the reset link from your email, or request a new one." });
      return;
    }
    void checkResetLink(token).then((r) => setLink(r.valid ? { state: "valid", email: r.email } : { state: "invalid", message: r.message }));
  }, [token]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!isStrongPassword(password)) {
      setError("Your new password doesn't meet all the requirements.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords don't match.");
      return;
    }
    setSubmitting(true);
    const result = await resetPassword(token, password);
    if (!result.ok) {
      setSubmitting(false);
      setError(result.message);
      return;
    }
    router.push("/login?reset=1");
  }

  if (link.state !== "valid") {
    return (
      <div className="text-center">
        <AuthCardIcon icon={LockIcon} />
        <h2 className="mt-5 text-[28px] font-extrabold tracking-tight text-[#0d1b52]">{link.state === "checking" ? "Checking your link…" : "Reset link not valid"}</h2>
        {link.state === "checking" ? (
          <Loader2 className="mx-auto mt-6 h-6 w-6 animate-spin text-brand-600" />
        ) : (
          <>
            <p className="mt-3 text-base text-[#4b5a7a]">{link.message}</p>
            <Link href="/forgot-password" className="mt-6 inline-flex h-12 items-center justify-center rounded-lg bg-[#0d63f3] px-6 text-base font-medium text-white hover:bg-brand-700">Request a new link</Link>
          </>
        )}
      </div>
    );
  }

  return (
    <>
      <AuthCardIcon icon={LockIcon} />
      <div className="mt-5 text-center">
        <h2 className="text-[32px] font-extrabold tracking-tight text-[#0d1b52]">Reset Your Password</h2>
        <p className="mt-2 text-base text-[#4b5a7a]">Enter a new password for <strong className="font-semibold">{link.email}</strong>.</p>
      </div>

      <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
        <div>
          <label htmlFor="new-password" className="mb-2 block text-[15px] font-medium text-[#0d1b52]">
            New Password
          </label>
          <IconInput
            id="new-password"
            icon={Lock}
            revealable
            concealedIcon="eye-off"
            autoComplete="new-password"
            placeholder="Enter your new password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError(null);
            }}
          />
        </div>
        <div>
          <label htmlFor="confirm-password" className="mb-2 block text-[15px] font-medium text-[#0d1b52]">
            Confirm New Password
          </label>
          <IconInput
            id="confirm-password"
            icon={Lock}
            revealable
            concealedIcon="eye-off"
            autoComplete="new-password"
            placeholder="Confirm your new password"
            value={confirm}
            invalid={confirm.length > 0 && confirm !== password}
            onChange={(e) => {
              setConfirm(e.target.value);
              setError(null);
            }}
          />
        </div>

        <PasswordRulesList value={password} />

        {error && (
          <p role="alert" className="flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">
            <AlertCircle className="h-4 w-4 flex-none" />
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#0d63f3] text-base font-medium text-white shadow-sm hover:bg-brand-700 disabled:opacity-70"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Reset Password
        </button>
      </form>
    </>
  );
}
