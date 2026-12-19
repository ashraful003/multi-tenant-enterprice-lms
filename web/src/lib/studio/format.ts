import type { StudioCourse, StudioResource } from "./types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Studio dates are shown in Dhaka time (UTC+6). */
const local = (iso: string) => new Date(new Date(iso).getTime() + 6 * 3_600_000);

export function fmtDate(iso: string) {
  const d = local(iso);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}
export function fmtTime(iso: string) {
  const d = local(iso);
  const h = d.getUTCHours();
  return `${((h + 11) % 12) + 1}:${String(d.getUTCMinutes()).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}
export const fmtDateTime = (iso: string) => `${fmtDate(iso)}, ${fmtTime(iso)}`;
export function monthDay(iso: string) {
  const d = local(iso);
  return { month: MONTHS[d.getUTCMonth()].toUpperCase(), day: String(d.getUTCDate()).padStart(2, "0"), weekday: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getUTCDay()] };
}
export function isoDay(iso: string) {
  const d = local(iso);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

export function ago(iso: string, now = Date.now()) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} minute${m === 1 ? "" : "s"} ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} day${d === 1 ? "" : "s"} ago`;
  return fmtDate(iso);
}

export function bytes(n: number) {
  if (!n) return "—";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 / 1024).toFixed(n < 100 * 1024 * 1024 ? 1 : 0)} MB`;
  return `${(n / 1024 ** 3).toFixed(1)} GB`;
}

/** 135 → "2h 15m" */
export function hm(min: number) {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h ? `${h}h ${m}m` : `${m}m`;
}
/** 1935 → "32 hours 15 minutes" */
export function hoursMinutes(min: number) {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return `${h} hour${h === 1 ? "" : "s"} ${m} minute${m === 1 ? "" : "s"}`;
}
/** 1482 → "24:42" */
export function mmss(sec: number) {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${String(m).padStart(2, "0")}:${r}`;
}

export const courseMinutes = (c: StudioCourse) => c.modules.reduce((s, m) => s + m.durationMin, 0);
export const courseLessons = (c: StudioCourse) => c.modules.reduce((s, m) => s + m.lessons.length, 0);

export const studioFileHref = (fileId: string, inline = false) => `/api/trainer/files/${encodeURIComponent(fileId)}${inline ? "?inline=1" : ""}`;
export function resourceHref(r: Pick<StudioResource, "fileId" | "name" | "url">, title: string) {
  if (r.fileId) return studioFileHref(r.fileId);
  if (r.url) return r.url;
  return `/api/trainer/files/generated?name=${encodeURIComponent(r.name)}&title=${encodeURIComponent(title)}`;
}

export function initials(name: string) {
  const parts = name.replace(/^(Dr|Md|Mr|Ms|Mrs)\.\s*/i, (m) => (m.toLowerCase().startsWith("md") ? "M " : "")).split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase();
}

/** Deterministic monthly series for charts (Jun → Nov like the designs). */
export function monthlyTrend(base: number, seed = 1) {
  const months = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
  const shape = [0.52, 0.62, 0.68, 0.74, 0.86, 0.9];
  const shape2 = [0.42, 0.55, 0.6, 0.66, 0.72, 0.8];
  return months.map((label, i) => ({ label, a: Math.round(base * shape[i] * (1 + ((seed * (i + 3)) % 7) / 100)), b: Math.round(base * shape2[i] * (1 + ((seed * (i + 5)) % 5) / 100)) }));
}

/** "Fri, Dec 20, 2024" */
export function longDay(iso: string) {
  return `${monthDay(iso).weekday}, ${fmtDate(iso)}`;
}
