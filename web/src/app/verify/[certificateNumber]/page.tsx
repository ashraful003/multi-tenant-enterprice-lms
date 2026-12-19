import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, BadgeCheck, ShieldAlert, ShieldCheck } from "lucide-react";
import { lmsUrl } from "@/lib/server/lms";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Proshikhon | Verify a certificate", robots: { index: false } };

interface Verification {
  certificateNumber: string;
  recipientName: string;
  organizationName: string;
  courseTitle: string;
  issuedAt: string;
  completedAt: string;
  expiresAt: string | null;
  status: "active" | "expired" | "revoked";
  hashValid: boolean;
  badgeValid: boolean;
  valid: boolean;
}

type Lookup = { kind: "found"; cert: Verification } | { kind: "missing" } | { kind: "unavailable" };

async function lookup(number: string): Promise<Lookup> {
  try {
    const res = await fetch(lmsUrl(`public/certificates/${encodeURIComponent(number)}`), { cache: "no-store" });
    if (res.status === 404) return { kind: "missing" };
    if (!res.ok) return { kind: "unavailable" };
    return { kind: "found", cert: ((await res.json()) as { data: Verification }).data };
  } catch {
    return { kind: "unavailable" };
  }
}

const date = (value: string) => new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-baseline sm:gap-6">
      <dt className="w-40 shrink-0 text-sm font-medium text-[#5b6786]">{label}</dt>
      <dd className="font-semibold text-[#0b1b5c]">{children}</dd>
    </div>
  );
}

export default async function VerifyPage({ params }: { params: { certificateNumber: string } }) {
  const number = decodeURIComponent(params.certificateNumber);
  const result = await lookup(number);

  return (
    <main className="min-h-screen bg-[#f5f8ff] px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <p className="text-center text-sm font-bold uppercase tracking-widest text-[#1a5cff]">Proshikhon · Certificate check</p>

        {result.kind === "found" ? <Found cert={result.cert} /> : (
          <section role="status" className="mt-6 rounded-xl border border-[#e3e9f7] bg-white p-8 text-center shadow-sm">
            <ShieldAlert className="mx-auto h-12 w-12 text-[#b42318]" />
            <h1 className="mt-3 text-2xl font-extrabold text-[#0b1b5c]">
              {result.kind === "missing" ? "No certificate found" : "Can’t check right now"}
            </h1>
            <p className="mt-2 text-[#3d4b6b]">
              {result.kind === "missing" ? (
                <>No certificate exists with the number <strong className="break-all">{number}</strong>. Check the number printed on the certificate, or scan its QR code again.</>
              ) : (
                "The verification service is not answering. Please try again in a few minutes."
              )}
            </p>
          </section>
        )}

        <p className="mt-6 text-center text-xs text-[#5b6786]">
          <Link href="/login" className="hover:underline">Sign in to Proshikhon</Link>
        </p>
      </div>
    </main>
  );
}

function Found({ cert }: { cert: Verification }) {
  const genuine = cert.hashValid;
  const tone = cert.valid ? "ok" : genuine ? "warn" : "bad";
  const Icon = tone === "ok" ? ShieldCheck : tone === "warn" ? AlertTriangle : ShieldAlert;
  const heading =
    tone === "ok" ? "This certificate is valid" : tone === "warn" ? (cert.status === "revoked" ? "This certificate was revoked" : "This certificate has expired") : "This certificate could not be verified";
  const colours = { ok: "text-[#067647] bg-[#ecfdf3]", warn: "text-[#8a5a00] bg-[#fff6e5]", bad: "text-[#b42318] bg-[#fef3f2]" }[tone];

  return (
    <section className="mt-6 overflow-hidden rounded-xl border border-[#e3e9f7] bg-white shadow-sm">
      <div role="status" className={`flex items-center gap-3 px-6 py-5 ${colours}`}>
        <Icon className="h-9 w-9 shrink-0" />
        <div>
          <h1 data-testid="verdict" className="text-xl font-extrabold">{heading}</h1>
          <p className="text-sm opacity-90">
            {tone === "ok" && "It was issued by the organization below and has not been changed since."}
            {tone === "warn" && "It is genuine, but it is no longer in force."}
            {tone === "bad" && "The record does not match its signature. Do not rely on this certificate."}
          </p>
        </div>
      </div>

      <dl className="divide-y divide-[#eef2fa] px-6">
        <Row label="Awarded to">{cert.recipientName}</Row>
        <Row label="Organization">{cert.organizationName}</Row>
        <Row label="Course">{cert.courseTitle}</Row>
        <Row label="Completed">{date(cert.completedAt)}</Row>
        <Row label="Valid until">{cert.expiresAt ? date(cert.expiresAt) : "No expiry"}</Row>
        <Row label="Certificate number"><span className="break-all font-mono text-sm">{cert.certificateNumber}</span></Row>
        <Row label="Record check">
          <span className="inline-flex items-center gap-1.5">
            {genuine ? <BadgeCheck className="h-4 w-4 text-[#067647]" /> : <ShieldAlert className="h-4 w-4 text-[#b42318]" />}
            {genuine ? "Hash valid" : "Hash does not match"}
          </span>
        </Row>
      </dl>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eef2fa] bg-[#fafbff] px-6 py-4 text-sm">
        <span className="text-[#3d4b6b]">
          Open Badges 3.0 credential: <strong>{cert.badgeValid ? "signature valid" : "signature not valid"}</strong>
        </span>
        <a className="font-medium text-[#1a5cff] hover:underline" href={`/verify/${encodeURIComponent(cert.certificateNumber)}/badge.json`}>
          Download the credential (JSON)
        </a>
      </div>
    </section>
  );
}
