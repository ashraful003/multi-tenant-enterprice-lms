"use client";

import { useState, type ReactNode } from "react";
import { CheckCircle2, ChevronDown, Circle, Copy, Eye, EyeOff, KeyRound, Lock, Mail, Phone, Sparkles, User, UserPlus } from "lucide-react";
import { ModalShell } from "@/components/org-admin/ui";
import { createLogin, type LoginRole } from "@/lib/accounts";
import { passwordRules } from "@/lib/password";
import { cn } from "@/lib/utils";

export const LOGIN_ROLE_LABEL: Record<LoginRole, string> = { learner: "Learner", trainer: "Trainer", org_admin: "HR / Organization Admin" };

/** 16 characters from the browser's cryptographic RNG, with every character type the password policy needs. */
export function generatePassword() {
  const sets = ["ABCDEFGHJKLMNPQRSTUVWXYZ", "abcdefghijkmnopqrstuvwxyz", "23456789", "!@#$%^&*?"];
  const all = sets.join("");
  const pick = (s: string) => s[crypto.getRandomValues(new Uint32Array(1))[0] % s.length];
  const chars = [...sets.map(pick), ...Array.from({ length: 12 }, () => pick(all))];
  for (let i = chars.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [chars[i], chars[j]] = [chars[j], chars[i]]; }
  return chars.join("");
}

const inputCls = "h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-[13px] text-[#0f1b3d] placeholder:text-slate-400 focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/15";

export interface PasswordState { password: string; confirm: string; mustChange: boolean }

/** Password + confirm with the same rules the sign-up page shows. */
export function PasswordFields({ value, onChange, email }: { value: PasswordState; onChange: (v: PasswordState) => void; email?: string }) {
  const [show, setShow] = useState(false);
  const [copied, setCopied] = useState(false);
  const mismatch = !!value.confirm && value.confirm !== value.password;
  return (
    <div className="flex flex-col gap-3">
      <div>
        <div className="mb-1 flex items-center justify-between">
          <span className="text-[12px] font-semibold text-[#0f1b3d]">Password</span>
          <span className="flex items-center gap-3">
            <button type="button" onClick={() => { const p = generatePassword(); onChange({ ...value, password: p, confirm: p }); setShow(true); }} className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#1a5cff] hover:underline"><Sparkles className="h-3.5 w-3.5" />Generate</button>
            {value.password && <button type="button" onClick={() => { void navigator.clipboard?.writeText(value.password).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }); }} className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-slate-500 hover:text-[#1a5cff]"><Copy className="h-3.5 w-3.5" />{copied ? "Copied" : "Copy"}</button>}
          </span>
        </div>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input type={show ? "text" : "password"} autoComplete="new-password" value={value.password} maxLength={128} onChange={(e) => onChange({ ...value, password: e.target.value })} placeholder="Enter a password" className={cn(inputCls, "pr-10")} />
          <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
        </div>
      </div>
      <div>
        <span className="mb-1 block text-[12px] font-semibold text-[#0f1b3d]">Confirm Password</span>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input type={show ? "text" : "password"} autoComplete="new-password" value={value.confirm} maxLength={128} onChange={(e) => onChange({ ...value, confirm: e.target.value })} placeholder="Re-enter the password" className={cn(inputCls, mismatch && "border-rose-300 bg-rose-50")} />
        </div>
        {mismatch && <p className="mt-1 text-[11px] text-rose-600">Passwords don&apos;t match.</p>}
      </div>
      <div className="rounded-xl bg-[#eef4ff] px-3.5 py-2.5">
        <p className="mb-1 text-[11.5px] font-semibold text-[#1a5cff]">The password must:</p>
        <ul className="space-y-0.5">
          {passwordRules.map((r) => { const ok = r.test(value.password); return (
            <li key={r.id} className={cn("flex items-center gap-2 text-[11.5px]", ok ? "text-emerald-700" : "text-slate-500")}>{ok ? <CheckCircle2 className="h-3.5 w-3.5 flex-none fill-emerald-500 text-white" /> : <Circle className="h-3.5 w-3.5 flex-none text-slate-300" />}{r.label}</li>
          ); })}
        </ul>
        {email && email.split("@")[0].length >= 3 && value.password.toLowerCase().includes(email.split("@")[0].toLowerCase()) && <p className="mt-1 text-[11px] text-rose-600">Don&apos;t use the email name in the password.</p>}
      </div>
      <label className="flex items-start gap-2 text-[12px] text-slate-700">
        <input type="checkbox" checked={value.mustChange} onChange={(e) => onChange({ ...value, mustChange: e.target.checked })} className="mt-0.5 h-3.5 w-3.5 accent-[#1a5cff]" />
        <span>Ask them to choose their own password at first sign-in <span className="text-slate-400">(recommended)</span></span>
      </label>
    </div>
  );
}

export const passwordReady = (v: PasswordState) => passwordRules.every((r) => r.test(v.password)) && v.password === v.confirm;

export interface LoginDone { name: string; email: string; role: LoginRole; created: boolean; tenant?: string; password: string; mustChange: boolean }

/**
 * Creates (or resets) the sign-in account for a person so they can log in with this email and password.
 * `extra` renders more fields above the login section; `validateExtra` checks them before saving.
 */
export function CreateLoginModal({ title, subtitle, initialName = "", initialEmail = "", roles, initialRole, lockIdentity, mode = "create", tenants, initialTenant, extra, validateExtra, submitLabel, step, onClose, onDone }: {
  title: string;
  subtitle?: string;
  initialName?: string;
  initialEmail?: string;
  roles: { role: LoginRole; label: string }[];
  initialRole?: string;
  lockIdentity?: boolean;
  mode?: "create" | "set-password";
  /** platform admins pick the organization */
  tenants?: string[];
  initialTenant?: string;
  extra?: ReactNode;
  validateExtra?: () => string | null;
  submitLabel?: string;
  step?: string;
  onClose: () => void;
  onDone: (d: LoginDone & { roleLabel: string }) => void;
}) {
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [phone, setPhone] = useState("");
  const [roleLabel, setRoleLabel] = useState(initialRole && roles.some((r) => r.label === initialRole) ? initialRole : roles[0].label);
  const [tenant, setTenant] = useState(initialTenant ?? tenants?.[0] ?? "");
  const [pw, setPw] = useState<PasswordState>({ password: "", confirm: "", mustChange: true });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const role = roles.find((r) => r.label === roleLabel)!.role;
  const emailOk = /^\S+@\S+\.\S+$/.test(email.trim());

  const submit = async () => {
    if (name.trim().length < 2) return setError("Enter the person's full name.");
    if (!emailOk) return setError("Enter a valid email address.");
    const extraErr = validateExtra?.();
    if (extraErr) return setError(extraErr);
    if (!passwordReady(pw)) return setError(pw.password !== pw.confirm ? "Passwords don't match." : "The password doesn't meet all the requirements.");
    setSaving(true);
    setError(null);
    const res = await createLogin({ name: name.trim(), email: email.trim(), role, tenant: tenants ? tenant : undefined, phone: phone.trim(), password: pw.password, mustChange: pw.mustChange }, mode);
    setSaving(false);
    if (!res.ok) return setError(res.message);
    onDone({ name: name.trim(), email: email.trim().toLowerCase(), role, roleLabel, created: res.created, tenant: tenants ? tenant : undefined, password: pw.password, mustChange: pw.mustChange });
  };

  return (
    <ModalShell title={title} subtitle={subtitle} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); void submit(); }} className="flex max-h-[70vh] flex-col gap-3 overflow-y-auto pr-1">
        {step && <span className="w-fit rounded-full bg-[#eef4ff] px-2.5 py-0.5 text-[11px] font-semibold text-[#1a5cff]">{step}</span>}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Full Name" icon={<User className="h-4 w-4" />} className="sm:col-span-2">
            <input value={name} readOnly={lockIdentity} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="Enter full name" className={cn(inputCls, lockIdentity && "bg-slate-50")} />
          </Field>
          <Field label="Email Address (used to sign in)" icon={<Mail className="h-4 w-4" />} className="sm:col-span-2">
            <input type="email" value={email} readOnly={lockIdentity} maxLength={120} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" className={cn(inputCls, lockIdentity && "bg-slate-50", email && !emailOk && "border-rose-300")} />
          </Field>
          {!lockIdentity && (
            <Field label="Phone (optional)" icon={<Phone className="h-4 w-4" />}>
              <input value={phone} maxLength={24} onChange={(e) => setPhone(e.target.value)} placeholder="+880 1XXX XXXXXX" className={inputCls} />
            </Field>
          )}
          <Field label="Role" icon={<KeyRound className="h-4 w-4" />} className={lockIdentity ? "sm:col-span-2" : ""}>
            {roles.length > 1 && !lockIdentity ? (
              <span className="relative block">
                <select value={roleLabel} onChange={(e) => setRoleLabel(e.target.value)} className={cn(inputCls, "appearance-none pr-8")}>{roles.map((r) => <option key={r.label}>{r.label}</option>)}</select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              </span>
            ) : <input value={roleLabel} readOnly className={cn(inputCls, "bg-slate-50")} />}
          </Field>
          {tenants && (
            <Field label="Organization" icon={<KeyRound className="h-4 w-4" />} className="sm:col-span-2">
              <span className="relative block">
                <select value={tenant} onChange={(e) => setTenant(e.target.value)} className={cn(inputCls, "appearance-none pr-8")}>{tenants.map((t) => <option key={t}>{t}</option>)}</select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              </span>
            </Field>
          )}
        </div>
        {extra}
        <PasswordFields value={pw} onChange={setPw} email={email} />
        {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-[12px] text-rose-600">{error}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1450e6] disabled:opacity-50"><UserPlus className="h-3.5 w-3.5" />{saving ? "Saving…" : submitLabel ?? (mode === "create" ? "Create account" : "Save password")}</button>
        </div>
      </form>
    </ModalShell>
  );
}

function Field({ label, icon, className, children }: { label: string; icon: ReactNode; className?: string; children: ReactNode }) {
  return (
    <label className={cn("flex flex-col gap-1", className)}>
      <span className="text-[12px] font-semibold text-[#0f1b3d]">{label}</span>
      <span className="relative block"><span className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-slate-400">{icon}</span>{children}</span>
    </label>
  );
}

/** After saving: what to tell the person so they can sign in. */
export function LoginCreatedModal({ done, onClose }: { done: LoginDone & { roleLabel: string }; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const details = `Sign in at ${typeof window !== "undefined" ? window.location.origin : ""}/login\nEmail: ${done.email}\nPassword: ${done.password}${done.mustChange ? "\nYou'll be asked to choose a new password the first time you sign in." : ""}`;
  return (
    <ModalShell title={done.created ? "Account created" : "Password updated"} subtitle={`${done.name} · ${done.roleLabel}${done.tenant ? ` · ${done.tenant}` : ""}`} onClose={onClose}>
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[12.5px] text-emerald-800">
        <p className="mb-1 flex items-center gap-1.5 font-semibold"><CheckCircle2 className="h-4 w-4 fill-emerald-600 text-white" />{done.name} can now sign in with this email and password.</p>
        <p>Email: <b>{done.email}</b></p>
        <p>Password: <b className="font-mono">{done.password}</b></p>
        {done.mustChange && <p className="mt-1 text-[11.5px] text-emerald-700">They&apos;ll choose their own password at first sign-in.</p>}
      </div>
      <p className="mt-2 text-[11.5px] text-slate-500">Share these details privately. The password isn&apos;t shown again.</p>
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" onClick={() => { void navigator.clipboard?.writeText(details).then(() => setCopied(true)); }} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Copy className="h-3.5 w-3.5" />{copied ? "Copied" : "Copy sign-in details"}</button>
        <button type="button" onClick={onClose} className="rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1450e6]">Done</button>
      </div>
    </ModalShell>
  );
}
