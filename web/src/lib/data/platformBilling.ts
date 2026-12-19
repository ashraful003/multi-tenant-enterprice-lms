// Platform Admin — Screen 15 (Billing & Revenue) dataset.
// Organizations carry their subscription terms; invoices and transactions are
// generated from those terms so every widget can be derived from the same data.
// The specs are tuned so the default view (Nov 1 – Nov 16, 2024) matches the
// Screen 15 design: $124,500 MRR (+12%), the outstanding balances, upcoming
// renewals and the latest transactions shown there.

export type BillingPlan = "Enterprise" | "Professional" | "Team" | "Starter" | "Custom";
export type BillingCycle = "Monthly" | "Yearly";
export type RenewalStatus = "Auto-renew" | "Manual" | "At risk";
export type InvoiceStatus = "Paid" | "Pending" | "Failed" | "Overdue";
export type TransactionStatus = "Success" | "Pending" | "Failed";

export const BILLING_PLANS: BillingPlan[] = ["Enterprise", "Professional", "Team", "Starter", "Custom"];
export const PLAN_COLORS: Record<BillingPlan, string> = {
  Enterprise: "#2563eb",
  Professional: "#22c55e",
  Team: "#f59e0b",
  Starter: "#8b5cf6",
  Custom: "#e11d48",
};

export const BILLING_NOW = new Date(2024, 10, 16, 10, 30, 0).getTime();
export const DAY_MS = 24 * 60 * 60 * 1000;
/** Days after issue before an invoice is due. */
export const INVOICE_TERMS_DAYS = 14;
/** A failed payment is retried this many days after "now". */
export const RETRY_AFTER_DAYS = 2;

export interface BillingOrg {
  id: string;
  code: string;
  name: string;
  plan: BillingPlan;
  cycle: BillingCycle;
  /** amount billed per cycle */
  amount: number;
  /** contract start — renewals fall on its anniversary */
  since: number;
  /** billing anchor — yearly orgs are invoiced on its anniversary, monthly orgs on its day of month */
  anchor: number;
  renewal: RenewalStatus;
  method: string;
  email: string;
}

export interface Invoice {
  id: string;
  orgId: string;
  issued: number;
  due: number;
  amount: number;
  description: string;
  /** Pending vs Overdue for "Unpaid" is derived from the due date; "Processing" has a pending transfer */
  state: "Paid" | "Failed" | "Unpaid" | "Processing";
  paidAt: number | null;
}

export interface Transaction {
  id: string;
  orgId: string;
  invoiceId: string;
  time: number;
  amount: number;
  description: string;
  status: TransactionStatus;
  method: string;
}

const d = (y: number, m: number, day: number, h = 9, min = 0) => new Date(y, m - 1, day, h, min, 0).getTime();

type Latest = "paid" | "processing" | "failed" | "unpaid";

interface OrgSpec extends Omit<BillingOrg, "id" | "email" | "anchor"> {
  anchor?: number;
  latest: Latest;
  domain: string;
  /** exact time the latest invoice was paid (or the pending transfer started) */
  latestAt?: number;
  latestDescription?: string;
  /** failed payment attempts on the latest invoice */
  failedAttempts?: number[];
}

const ORG_SPECS: OrgSpec[] = [
  { code: "AC", name: "Acme Corp", plan: "Enterprise", cycle: "Monthly", amount: 12500, since: d(2023, 2, 1), renewal: "Auto-renew", method: "Visa •••• 4242", latest: "paid", latestAt: d(2024, 11, 16, 10, 24), domain: "acmecorp.com" },
  { code: "GT", name: "GlobalTech", plan: "Professional", cycle: "Yearly", amount: 25000, since: d(2023, 1, 15), renewal: "Auto-renew", method: "Bank Transfer", latest: "paid", domain: "globaltech.com" },
  { code: "IN", name: "InnovateSoft", plan: "Team", cycle: "Monthly", amount: 4800, since: d(2023, 8, 20), renewal: "Auto-renew", method: "Bank Transfer", latest: "processing", latestAt: d(2024, 11, 15, 11, 2), domain: "innovatesoft.io" },
  { code: "BL", name: "BrightLearn", plan: "Professional", cycle: "Monthly", amount: 8900, since: d(2023, 2, 5), renewal: "Auto-renew", method: "Mastercard •••• 3187", latest: "paid", latestAt: d(2024, 11, 14, 9, 41), latestDescription: "Subscription renewal", domain: "brightlearn.edu" },
  { code: "NS", name: "NextStep Ltd.", plan: "Enterprise", cycle: "Yearly", amount: 38000, since: d(2023, 1, 20), anchor: d(2022, 10, 28), renewal: "At risk", method: "Visa •••• 9012", latest: "failed", failedAttempts: [d(2024, 11, 4, 14, 12), d(2024, 11, 9, 10, 5), d(2024, 11, 13, 16, 27)], domain: "nextstep.co" },
  { code: "CH", name: "CareWell Health", plan: "Team", cycle: "Monthly", amount: 6200, since: d(2023, 2, 12), anchor: d(2023, 3, 2), renewal: "Auto-renew", method: "Visa •••• 1881", latest: "paid", domain: "carewell.org" },
  { code: "EP", name: "EduPartners", plan: "Professional", cycle: "Monthly", amount: 12600, since: d(2023, 5, 21), renewal: "Manual", method: "Bank Transfer", latest: "unpaid", domain: "edupartners.org" },
  { code: "SF", name: "SkillForge", plan: "Team", cycle: "Monthly", amount: 7400, since: d(2023, 3, 25), renewal: "Manual", method: "Mastercard •••• 5521", latest: "unpaid", domain: "skillforge.io" },
  { code: "LH", name: "LearnHub", plan: "Starter", cycle: "Monthly", amount: 4200, since: d(2023, 4, 5), renewal: "Auto-renew", method: "Visa •••• 7310", latest: "unpaid", domain: "learnhub.app" },
  { code: "AI", name: "Alpha Institute", plan: "Starter", cycle: "Monthly", amount: 3800, since: d(2023, 6, 8), renewal: "Manual", method: "Bank Transfer", latest: "unpaid", domain: "alpha-institute.edu" },
  { code: "AM", name: "Apex Manufacturing", plan: "Enterprise", cycle: "Monthly", amount: 8550, since: d(2023, 3, 3), renewal: "Auto-renew", method: "Bank Transfer", latest: "paid", domain: "apexmfg.com" },
  { code: "MS", name: "Maple Schools", plan: "Team", cycle: "Monthly", amount: 3600, since: d(2024, 5, 7), renewal: "Auto-renew", method: "Visa •••• 6630", latest: "paid", domain: "mapleschools.org" },
  { code: "RH", name: "Riverstone Hospital", plan: "Custom", cycle: "Yearly", amount: 36000, since: d(2023, 6, 1), renewal: "Auto-renew", method: "Bank Transfer", latest: "paid", domain: "riverstone.health" },
  { code: "LR", name: "Lumina Retail", plan: "Professional", cycle: "Monthly", amount: 6000, since: d(2023, 7, 4), renewal: "Auto-renew", method: "Mastercard •••• 2045", latest: "paid", domain: "luminaretail.com" },
  { code: "CS", name: "Cobalt Systems", plan: "Team", cycle: "Monthly", amount: 4100, since: d(2023, 8, 2), renewal: "Auto-renew", method: "Visa •••• 0915", latest: "paid", domain: "cobaltsys.io" },
  { code: "EF", name: "Evergreen Foods", plan: "Starter", cycle: "Monthly", amount: 1900, since: d(2024, 9, 6), renewal: "Auto-renew", method: "Visa •••• 4471", latest: "paid", domain: "evergreenfoods.com" },
  { code: "SL", name: "Silverline Logistics", plan: "Professional", cycle: "Yearly", amount: 31200, since: d(2023, 3, 20), renewal: "Auto-renew", method: "Bank Transfer", latest: "paid", domain: "silverline.co" },
  { code: "BT", name: "Brightwave Telecom", plan: "Enterprise", cycle: "Monthly", amount: 6200, since: d(2023, 5, 18), renewal: "Auto-renew", method: "Bank Transfer", latest: "paid", domain: "brightwave.net" },
  { code: "KF", name: "Keystone Finance", plan: "Custom", cycle: "Monthly", amount: 5200, since: d(2024, 11, 6), renewal: "Manual", method: "Bank Transfer", latest: "paid", domain: "keystonefin.com" },
  { code: "PB", name: "Pinnacle Builders", plan: "Starter", cycle: "Monthly", amount: 2400, since: d(2024, 11, 2), renewal: "Auto-renew", method: "Mastercard •••• 7788", latest: "paid", domain: "pinnaclebuild.com" },
  { code: "HA", name: "Harbor Academy", plan: "Team", cycle: "Monthly", amount: 3900, since: d(2024, 11, 1), renewal: "Auto-renew", method: "Visa •••• 3302", latest: "paid", domain: "harbor.academy" },
  { code: "SM", name: "Starlight Media", plan: "Professional", cycle: "Monthly", amount: 6800, since: d(2023, 7, 27), renewal: "Auto-renew", method: "Visa •••• 8814", latest: "paid", domain: "starlightmedia.tv" },
  { code: "AE", name: "Atlas Energy", plan: "Enterprise", cycle: "Yearly", amount: 30000, since: d(2023, 2, 26), renewal: "Auto-renew", method: "Bank Transfer", latest: "paid", domain: "atlasenergy.com" },
  { code: "QE", name: "Quantum Ed", plan: "Starter", cycle: "Monthly", amount: 2100, since: d(2024, 11, 4), renewal: "Auto-renew", method: "Visa •••• 5090", latest: "paid", domain: "quantumed.io" },
];

/** Advance payments outside the regular billing schedule. */
const EXTRA_PAYMENTS = [
  { code: "GT", issued: d(2024, 11, 15, 9, 0), paidAt: d(2024, 11, 15, 15, 18), description: "Annual subscription" },
];

/** Billing dates (issue dates) for an org up to `until`. */
export function billingDates(org: Pick<BillingOrg, "anchor" | "cycle">, until: number): number[] {
  const s = new Date(org.anchor);
  const out: number[] = [];
  if (!Number.isFinite(s.getTime())) return out;
  for (let i = 0; i < 1200; i++) {
    const t = org.cycle === "Yearly"
      ? new Date(s.getFullYear() + i, s.getMonth(), s.getDate(), 9).getTime()
      : new Date(s.getFullYear(), s.getMonth() + i, Math.min(s.getDate(), 28), 9).getTime();
    if (t > until) break;
    out.push(t);
  }
  return out;
}

export function nextBillingDate(org: Pick<BillingOrg, "anchor" | "cycle">, after: number): number {
  const dates = billingDates(org, after + 400 * DAY_MS);
  return dates.find((t) => t > after) ?? after;
}

/** Monthly-equivalent recurring revenue. */
export const monthlyValue = (o: Pick<BillingOrg, "amount" | "cycle">) => (o.cycle === "Yearly" ? o.amount / 12 : o.amount);

function generate() {
  const orgs: BillingOrg[] = [];
  const invoices: Omit<Invoice, "id">[] = [];
  const raw: (Omit<Transaction, "id" | "invoiceId"> & { inv: Omit<Invoice, "id"> })[] = [];
  const historyStart = new Date(2023, 10, 1).getTime();
  // regular payments this month land before the design's latest transactions
  const quietUntil = d(2024, 11, 12, 18, 0);

  ORG_SPECS.forEach((spec, idx) => {
    const { latest, domain, latestAt, latestDescription, failedAttempts, anchor, ...rest } = spec;
    const org: BillingOrg = { ...rest, anchor: anchor ?? rest.since, id: `org-${idx + 1}`, email: `billing@${domain}` };
    orgs.push(org);
    const dates = billingDates(org, BILLING_NOW).filter((t) => t >= historyStart && t >= org.since - DAY_MS);
    dates.forEach((issued, i) => {
      const isLast = i === dates.length - 1;
      const description = isLast && latestDescription
        ? latestDescription
        : org.cycle === "Yearly" ? "Subscription renewal" : "Invoice payment";
      const due = issued + INVOICE_TERMS_DAYS * DAY_MS;
      let pay = issued + ((idx * 7 + i * 3) % 4) * DAY_MS + 3600_000 * (1 + ((idx + i) % 7));
      if (pay > d(2024, 11, 1) && pay > quietUntil) pay = Math.max(issued + 3600_000, quietUntil - idx * 3600_000);
      const base = { orgId: org.id, issued, due, amount: org.amount, description };

      if (isLast && latest !== "paid") {
        if (latest === "failed") {
          const inv = { ...base, state: "Failed" as const, paidAt: null };
          invoices.push(inv);
          (failedAttempts ?? [pay]).forEach((t) => raw.push({ inv, orgId: org.id, time: t, amount: org.amount, description: "Payment attempt", status: "Failed", method: org.method }));
        } else if (latest === "processing") {
          const inv = { ...base, state: "Processing" as const, paidAt: null };
          invoices.push(inv);
          raw.push({ inv, orgId: org.id, time: latestAt ?? pay, amount: org.amount, description, status: "Pending", method: "—" });
        } else {
          invoices.push({ ...base, state: "Unpaid", paidAt: null });
        }
        return;
      }
      const paidAt = isLast && latestAt ? latestAt : Math.min(pay, BILLING_NOW - 3600_000);
      const inv = { ...base, state: "Paid" as const, paidAt };
      invoices.push(inv);
      // an occasional failed first attempt (older invoices only) followed by a successful retry
      if (issued < d(2024, 10, 15) && (idx * 13 + i * 7) % 23 === 0) {
        raw.push({ inv, orgId: org.id, time: paidAt - DAY_MS, amount: org.amount, description: "Payment attempt", status: "Failed", method: org.method });
      }
      raw.push({ inv, orgId: org.id, time: paidAt, amount: org.amount, description, status: "Success", method: org.method });
    });
  });

  for (const extra of EXTRA_PAYMENTS) {
    const org = orgs.find((o) => o.code === extra.code)!;
    const inv = { orgId: org.id, issued: extra.issued, due: extra.issued + INVOICE_TERMS_DAYS * DAY_MS, amount: org.amount, description: extra.description, state: "Paid" as const, paidAt: extra.paidAt };
    invoices.push(inv);
    raw.push({ inv, orgId: org.id, time: extra.paidAt, amount: org.amount, description: extra.description, status: "Success", method: org.method });
  }

  // number invoices and transactions chronologically so the newest match the design (#INV-2024-1187, TXN-2024-8832)
  invoices.sort((a, b) => a.issued - b.issued);
  const invoiceIds = new Map(invoices.map((inv, i) => [inv, `INV-2024-${1187 - (invoices.length - 1 - i)}`]));
  raw.sort((a, b) => a.time - b.time);
  const transactions: Transaction[] = raw
    .map(({ inv, ...t }, i) => ({ ...t, invoiceId: invoiceIds.get(inv)!, id: `TXN-2024-${8832 - (raw.length - 1 - i)}` }))
    .reverse();
  const numbered: Invoice[] = invoices.map((inv) => ({ ...inv, id: invoiceIds.get(inv)! })).reverse();
  return { orgs, invoices: numbered, transactions };
}

const generated = generate();
export const billingOrgs: BillingOrg[] = generated.orgs;
export const billingInvoices: Invoice[] = generated.invoices;
export const billingTransactions: Transaction[] = generated.transactions;
