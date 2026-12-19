"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail, Lock, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { OpenBookIcon, PeopleIcon, RisingBarsIcon } from "@/components/auth/FilledIcons";
import { AccentWord, AuthLayout, type AuthFeature } from "@/components/auth/AuthLayout";
import { GoogleIcon, MicrosoftIcon, SsoAccountPicker, type SsoProvider } from "@/components/auth/SsoAccountPicker";
import { IconInput } from "@/components/common/IconInput";
import { useSession } from "@/components/providers/SessionProvider";
import { authenticate } from "@/lib/accounts";
import { roleHome, type SessionUser } from "@/lib/session";
import { canAccess } from "@/lib/access";

const features: AuthFeature[] = [
  { icon: OpenBookIcon, tone: "bg-[#dfeafc] text-[#1f63e6]", title: "Flexible Learning", description: "Learn at your own pace" },
  { icon: RisingBarsIcon, tone: "bg-[#dcf5e7] text-[#22b566]", title: "Track Progress", description: "See your growth journey" },
  { icon: PeopleIcon, tone: "bg-[#ece6fb] text-[#7c3aed]", title: "Achieve More", description: "Gain recognized certificates" },
];

export default function LoginPage() {
  return (
    <AuthLayout
      heading={
        <>
          Learning
          <br />
          Today for a
          <br />
          <AccentWord>Brighter</AccentWord> <AccentWord underline>Tomorrow</AccentWord>
        </>
      }
      showPlane
      artwork={{ src: "/images/auth-learner.png", alt: "Learner studying on a laptop", width: 1786, height: 881 }}
      description="Build skills, achieve goals, and grow with Proshikhon – your partner in lifelong learning."
      features={features}
    >
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthLayout>
  );
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { signIn } = useSession();
  const registeredEmail = params.get("registered");
  const resetEmail = params.get("reset");
  const [email, setEmail] = useState(registeredEmail ?? "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sso, setSso] = useState<SsoProvider | null>(null);

  function finishSignIn(user: SessionUser, mustChangePassword = false) {
    signIn(user.role, user);
    // still on the temporary password: changing it comes first
    if (mustChangePassword) {
      router.push("/account-settings/change-password?required=1");
      return;
    }
    // Back to the page that asked for sign-in, when it's a same-site page this role may open.
    const next = params.get("next");
    const safeNext = next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") && canAccess(user.role, new URL(next, "http://x").pathname) ? next : null;
    router.push(safeNext ?? roleHome[user.role]);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError("Please enter your email address and password.");
      return;
    }
    setSubmitting(true);
    const result = await authenticate(email, password);
    if (!result.ok) {
      setSubmitting(false);
      setPassword("");
      setError(result.message);
      return;
    }
    finishSignIn(result.user, result.mustChangePassword);
  }

  return (
    <>
      <div className="text-center">
        <h2 className="text-[32px] font-extrabold tracking-tight text-ink-900">Welcome Back!</h2>
        <p className="mt-2 text-base text-slate-500">Log in to your Proshikhon account</p>
      </div>

      {(registeredEmail || resetEmail) && !error && (
        <p role="status" className="mt-6 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4 flex-none" />
          {registeredEmail ? "Account created!" : "Password updated!"} Log in with your new password.
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
        <div>
          <label htmlFor="email" className="mb-2 block text-[15px] font-semibold text-ink-900">
            Email Address
          </label>
          <IconInput
            id="email"
            icon={Mail}
            type="email"
            autoComplete="username"
            placeholder="Enter your email address"
            value={email}
            invalid={!!error}
            onChange={(e) => {
              setEmail(e.target.value);
              setError(null);
            }}
          />
        </div>
        <div>
          <label htmlFor="password" className="mb-2 block text-[15px] font-semibold text-ink-900">
            Password
          </label>
          <IconInput
            id="password"
            icon={Lock}
            revealable
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            invalid={!!error}
            onChange={(e) => {
              setPassword(e.target.value);
              setError(null);
            }}
          />
          <div className="mt-3 text-right">
            <Link href="/forgot-password" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
              Forgot Password?
            </Link>
          </div>
        </div>

        {error && (
          <p role="alert" className="flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">
            <AlertCircle className="h-4 w-4 flex-none" />
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#0d63f3] text-base font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-70"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Log In
        </button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs font-medium text-slate-500">
        <span className="h-px flex-1 bg-slate-200" />
        OR
        <span className="h-px flex-1 bg-slate-200" />
      </div>

      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setSso("google")}
          className="flex h-12 w-full items-center justify-center gap-3 rounded-lg border border-slate-200 bg-white text-base font-medium text-ink-900 hover:bg-slate-50"
        >
          <GoogleIcon className="h-5 w-5" />
          Continue with Google
        </button>
        <button
          type="button"
          onClick={() => setSso("microsoft")}
          className="flex h-12 w-full items-center justify-center gap-3 rounded-lg border border-slate-200 bg-white text-base font-medium text-ink-900 hover:bg-slate-50"
        >
          <MicrosoftIcon className="h-5 w-5" />
          Continue with Microsoft
        </button>
      </div>

      <p className="mt-7 text-center text-[15px] text-slate-600">
        Don&apos;t have an account?{" "}
        <Link href="/signup" className="font-semibold text-brand-600 hover:text-brand-700">
          Sign Up
        </Link>
      </p>

      {sso && <SsoAccountPicker provider={sso} onClose={() => setSso(null)} onSignedIn={finishSignIn} />}
    </>
  );
}
