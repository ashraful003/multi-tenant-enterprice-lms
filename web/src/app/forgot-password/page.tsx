"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Mail, ArrowLeft, Info, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { AccentWord, AuthCardIcon, AuthLayout, type AuthFeature } from "@/components/auth/AuthLayout";
import { BoltIcon, EnvelopeIcon, OutlineEnvelopeIcon, ShieldArrowIcon } from "@/components/auth/FilledIcons";
import { IconInput } from "@/components/common/IconInput";
import { requestPasswordReset } from "@/lib/accounts";

const features: AuthFeature[] = [
  { icon: ShieldArrowIcon, tone: "bg-[#dfeafc] text-[#1f63e6]", title: "Secure", description: "Your information is always safe with us." },
  { icon: BoltIcon, tone: "bg-[#dcf5e7] text-[#22b566]", title: "Quick", description: "Get the reset link in seconds." },
  { icon: EnvelopeIcon, tone: "bg-[#ece6fb] text-[#7c3aed]", title: "Easy", description: "Simple and hassle-free process." },
];

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<{ message: string; devResetLink?: string } | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const value = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(value)) {
      setError("Please enter a valid email address.");
      return;
    }
    // The answer never says whether the account exists, so this form can't be used to discover accounts.
    setSending(true);
    setSent(await requestPasswordReset(value));
    setSending(false);
  }

  return (
    <AuthLayout
      heading={
        <>
          Forgot
          <br />
          Your <AccentWord underline="short">Password?</AccentWord>
        </>
      }
      description="No worries! Enter your registered email address and we'll send you a link to reset your password."
      features={features}
      artwork={{
        src: "/images/forgot-learner.webp",
        alt: "Learner thinking about a locked account",
        width: 1804,
        height: 872,
        handwritingClassName: "bottom-[60%] right-[1%]",
      }}
    >
      <AuthCardIcon icon={OutlineEnvelopeIcon} />
      <div className="mt-6 text-center">
        <h2 className="text-[32px] font-extrabold tracking-tight text-ink-900">Reset Your Password</h2>
        <p className="mx-auto mt-3 max-w-md text-base leading-relaxed text-slate-500">
          Enter your registered email address and we&apos;ll send you a link to reset your password.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-8" noValidate>
        <label htmlFor="email" className="mb-2 block text-[15px] font-semibold text-ink-900">
          Email Address
        </label>
        <IconInput
          id="email"
          icon={Mail}
          type="email"
          autoComplete="email"
          placeholder="Enter your email address"
          value={email}
          invalid={!!error}
          onChange={(e) => {
            setEmail(e.target.value);
            setError(null);
          }}
        />
        {error && (
          <p role="alert" className="mt-2 flex items-center gap-1.5 text-sm text-rose-600">
            <AlertCircle className="h-4 w-4 flex-none" />
            {error}
          </p>
        )}
        {sent && (
          <div role="status" className="mt-4 rounded-lg bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700">
            <p className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 flex-none" />{sent.message}</p>
            {sent.devResetLink && (
              <p className="mt-2 border-t border-emerald-200 pt-2 text-xs text-emerald-800">
                Development only (no mail server is connected):{" "}
                <Link href={sent.devResetLink} className="font-semibold underline">open the reset link</Link>
              </p>
            )}
          </div>
        )}
        <button
          type="submit"
          disabled={sending}
          className="mt-8 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#0d63f3] text-base font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-70"
        >
          {sending && <Loader2 className="h-4 w-4 animate-spin" />}
          {sent ? "Send Again" : "Send Reset Link"}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs font-medium text-slate-500">
        <span className="h-px flex-1 bg-slate-200" />
        OR
        <span className="h-px flex-1 bg-slate-200" />
      </div>

      <Link
        href="/login"
        className="flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-[#9bbcf5] text-base font-medium text-[#0d63f3] hover:bg-brand-50"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Login
      </Link>

      <div className="mt-7 flex items-center gap-3 rounded-lg bg-[#eef4fd] px-5 py-5 text-sm leading-relaxed text-[#1f3a8a]">
        <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-[#0d63f3] text-white">
          <Info className="h-4 w-4" />
        </span>
        <p>
          Check your inbox (and spam folder) for the reset link.
          <br />
          The link will expire in <strong className="font-bold text-ink-900">30 minutes.</strong>
        </p>
      </div>
    </AuthLayout>
  );
}
