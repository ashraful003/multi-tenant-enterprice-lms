"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Award, BarChart3, Check, CheckCircle2, GraduationCap, Info, Loader2, Lock, Mail, Phone, ShieldCheck, User } from "lucide-react";
import { AccentWord, AuthLayout, type AuthFeature } from "@/components/auth/AuthLayout";
import { IconInput } from "@/components/common/IconInput";
import { registerAccount, type RegistrationInput } from "@/lib/accounts";
import { isStrongPassword, passwordRules } from "@/lib/password";
import { roleHome } from "@/lib/session";
import { useSession } from "@/components/providers/SessionProvider";
import { cn } from "@/lib/utils";

const features: AuthFeature[] = [
  { icon: GraduationCap, tone: "bg-blue-100 text-brand-600", title: "Learn at Your Pace", description: "Courses on the web and the mobile app" },
  { icon: BarChart3, tone: "bg-emerald-100 text-emerald-600", title: "Track Your Progress", description: "See every course and goal in one dashboard" },
  { icon: Award, tone: "bg-violet-100 text-violet-600", title: "Earn Certificates", description: "Get recognized for what you learn" },
];

const STRENGTH = [
  { label: "Too weak", bar: "bg-rose-500", text: "text-rose-600" },
  { label: "Weak", bar: "bg-orange-500", text: "text-orange-600" },
  { label: "Fair", bar: "bg-amber-500", text: "text-amber-600" },
  { label: "Good", bar: "bg-lime-500", text: "text-lime-700" },
  { label: "Strong", bar: "bg-emerald-500", text: "text-emerald-600" },
];

type Errors = Partial<Record<keyof RegistrationInput | "confirm" | "terms", string>>;

export default function SignUpPage() {
  const router = useRouter();
  const { signIn } = useSession();
  const [form, setForm] = useState<RegistrationInput>({ fullName: "", email: "", phone: "", password: "" });
  const [confirm, setConfirm] = useState("");
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);

  const passed = passwordRules.filter((r) => r.test(form.password)).length;
  const strength = form.password ? STRENGTH[Math.max(0, passed - 1)] : null;
  const confirmMatches = !!confirm && confirm === form.password;

  function update(field: keyof RegistrationInput, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  }

  function validate(): Errors {
    const next: Errors = {};
    if (form.fullName.trim().length < 2) next.fullName = "Please enter your full name.";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = "Please enter a valid email address.";
    if (form.phone.trim() && !/^\+?[\d\s()-]{7,20}$/.test(form.phone.trim())) next.phone = "Enter a valid phone number, or leave it empty.";
    if (!isStrongPassword(form.password)) next.password = "Your password doesn't meet all the requirements.";
    if (confirm !== form.password) next.confirm = "Passwords don't match.";
    if (!terms) next.terms = "Please accept the Terms of Service and Privacy Policy.";
    return next;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    const result = await registerAccount({ ...form, fullName: form.fullName.trim(), email: form.email.trim(), phone: form.phone.trim() });
    if (!result.ok) {
      setSubmitting(false);
      setErrors({ [result.field]: result.message });
      return;
    }
    // the server has already signed the new account in
    signIn(result.user.role, result.user);
    router.push(roleHome[result.user.role]);
  }

  return (
    <AuthLayout
      heading={
        <>
          Start Your
          <br />
          <AccentWord underline>Learning</AccentWord> Journey
        </>
      }
      description="Create your free Proshikhon learner account to explore courses, track your progress and earn certificates."
      features={features}
    >
      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef4ff] px-3 py-1 text-xs font-semibold text-brand-600">
          <GraduationCap className="h-3.5 w-3.5" />
          Learner account
        </span>
        <h2 className="mt-3 text-[30px] font-extrabold tracking-tight text-ink-900 sm:text-[32px]">Create your account</h2>
        <p className="mt-1.5 text-[15px] text-slate-500">It&apos;s free and only takes a minute.</p>
      </div>

      <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
        <Field id="fullName" label="Full Name" error={errors.fullName}>
          <IconInput id="fullName" icon={User} autoComplete="name" placeholder="Enter your full name" value={form.fullName} invalid={!!errors.fullName} onChange={(e) => update("fullName", e.target.value)} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="email" label="Email Address" error={errors.email}>
            <IconInput id="email" icon={Mail} type="email" autoComplete="email" placeholder="you@example.com" value={form.email} invalid={!!errors.email} onChange={(e) => update("email", e.target.value)} />
          </Field>
          <Field id="phone" label="Phone" optional error={errors.phone}>
            <IconInput id="phone" icon={Phone} type="tel" autoComplete="tel" placeholder="+880 1XXX XXXXXX" value={form.phone} invalid={!!errors.phone} onChange={(e) => update("phone", e.target.value)} />
          </Field>
        </div>

        <Field id="password" label="Password" error={errors.password}>
          <IconInput id="password" icon={Lock} revealable autoComplete="new-password" placeholder="Create a password" value={form.password} invalid={!!errors.password} onChange={(e) => update("password", e.target.value)} />
          {strength && (
            <div className="mt-2 flex items-center gap-3" aria-live="polite">
              <div className="grid flex-1 grid-cols-5 gap-1.5">
                {STRENGTH.map((_, i) => <span key={i} className={cn("h-1.5 rounded-full transition-colors", i < passed ? strength.bar : "bg-slate-200")} />)}
              </div>
              <span className={cn("w-16 text-right text-xs font-semibold", strength.text)}>{strength.label}</span>
            </div>
          )}
        </Field>

        <Field id="confirm" label="Confirm Password" error={errors.confirm}>
          <IconInput
              id="confirm"
              icon={Lock}
              revealable
              autoComplete="new-password"
              placeholder="Re-enter your password"
              value={confirm}
              invalid={!!errors.confirm}
              onChange={(e) => {
                setConfirm(e.target.value);
                setErrors((x) => ({ ...x, confirm: undefined }));
              }}
            />
          {confirmMatches && !errors.confirm && <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-emerald-600"><CheckCircle2 className="h-3.5 w-3.5" />Passwords match</p>}
        </Field>

        <div className="rounded-xl border border-[#dbe7fb] bg-[#f5f9ff] px-4 py-3">
          <p className="flex items-center gap-1.5 text-[13px] font-semibold text-[#1f63e6]"><ShieldCheck className="h-4 w-4" />Your password must include</p>
          <ul className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2">
            {passwordRules.map((rule) => {
              const ok = rule.test(form.password);
              return (
                <li key={rule.id} className={cn("flex items-start gap-2 text-[12.5px] leading-snug", ok ? "text-[#2b3a67]" : "text-slate-500", rule.id === "special" && "sm:col-span-2")}>
                  <span className={cn("mt-px flex h-4 w-4 flex-none items-center justify-center rounded-full", ok ? "bg-emerald-500 text-white" : "border border-slate-300 bg-white")}>{ok && <Check className="h-3 w-3" strokeWidth={3} />}</span>
                  {rule.label.replace(/^(Be|Include) at least/, "At least")}
                  <span className="sr-only">{ok ? "(met)" : "(not met)"}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <label className="flex items-start gap-2.5 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={terms}
              onChange={(e) => {
                setTerms(e.target.checked);
                setErrors((x) => ({ ...x, terms: undefined }));
              }}
              className="mt-0.5 h-4 w-4 flex-none rounded border-slate-300 accent-brand-600"
            />
            <span>
              I agree to the{" "}
              <Link href="/help" className="font-medium text-brand-600 hover:text-brand-700">Terms of Service</Link> and{" "}
              <Link href="/help" className="font-medium text-brand-600 hover:text-brand-700">Privacy Policy</Link>.
            </span>
          </label>
          {errors.terms && <ErrorText>{errors.terms}</ErrorText>}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0d63f3] text-base font-semibold text-white shadow-[0_8px_20px_-8px_rgba(13,99,243,0.6)] transition hover:bg-brand-700 disabled:opacity-70"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? "Creating your account…" : "Create Account"}
        </button>
      </form>

      <p className="mt-6 text-center text-[15px] text-slate-600">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-brand-600 hover:text-brand-700">
          Log In
        </Link>
      </p>

      <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-slate-50 px-4 py-3 text-[12.5px] leading-relaxed text-slate-600">
        <Info className="mt-0.5 h-4 w-4 flex-none text-slate-400" />
        <span>
          <span className="font-semibold text-slate-700">Trainer or HR / organization admin?</span> You don&apos;t need to sign up — your organization admin creates your account and shares your sign-in email and password.
        </span>
      </div>
    </AuthLayout>
  );
}

function Field({ id, label, optional, error, children }: { id: string; label: string; optional?: boolean; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 flex items-baseline gap-1.5 text-[15px] font-semibold text-ink-900">
        {label}
        {optional && <span className="text-xs font-normal text-slate-400">(optional)</span>}
      </label>
      {children}
      {error && <ErrorText>{error}</ErrorText>}
    </div>
  );
}

function ErrorText({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="mt-1.5 flex items-start gap-1.5 text-sm text-rose-600">
      <AlertCircle className="mt-0.5 h-4 w-4 flex-none" />
      {children}
    </p>
  );
}
