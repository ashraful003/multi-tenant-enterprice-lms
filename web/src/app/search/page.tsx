"use client";

import { Suspense, useMemo, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  Search,
  X,
  SlidersHorizontal,
  Bookmark,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  User,
  Clock,
  BarChart2,
  Star,
  CalendarDays,
  Award,
  Library,
  Users,
  SquareChartGantt,
  SearchX,
  Building2,
  ClipboardList,
  BarChart3,
  Server,
  Database,
  MessagesSquare,
  FilePen,
} from "lucide-react";
import { SharedShell } from "@/components/layout/SharedShell";
import { SearchThumbnail } from "@/components/learner/SearchThumbnail";
import { useSession } from "@/components/providers/SessionProvider";
import { searchScopes, type SearchDetail, type SearchResult, type SearchResultType, type SearchThumb } from "@/lib/data/sharedSearch";
import type { Role } from "@/lib/session";
import { cn } from "@/lib/utils";

const NAVY = "text-[#0d1b52]";
const PAGE_SIZE = 5;

const typePlural: Record<SearchResultType, string> = {
  Course: "Courses",
  Lesson: "Lessons",
  Assignment: "Assignments",
  Exam: "Exams",
  Instructor: "Instructors",
  Certificate: "Certificates",
  Article: "Articles",
  Discussion: "Discussions",
  "Question Bank": "Question Banks",
  Cohort: "Cohorts",
  Employee: "Employees",
  Department: "Departments",
  "Training Record": "Training Records",
  Report: "Reports",
  Organization: "Organizations",
  Tenant: "Tenants",
  Infrastructure: "Infrastructure",
};

const typeThumb: Partial<Record<SearchResultType, SearchThumb>> = {
  Course: "neural",
  Lesson: "play",
  Assignment: "document",
  Instructor: "person",
  Certificate: "certificate",
  Employee: "person",
};

const typeTileIcon: Partial<Record<SearchResultType, LucideIcon>> = {
  Exam: FilePen,
  Discussion: MessagesSquare,
  "Question Bank": Library,
  Cohort: Users,
  Department: Building2,
  "Training Record": ClipboardList,
  Report: BarChart3,
  Organization: Building2,
  Tenant: Database,
  Infrastructure: Server,
};

const detailIcons: Record<SearchDetail["icon"], LucideIcon> = {
  author: User,
  clock: Clock,
  level: BarChart2,
  levelBox: SquareChartGantt,
  star: Star,
  calendar: CalendarDays,
  points: Award,
  courses: Library,
  learners: Users,
};

const durationBuckets = [
  { id: "short", label: "Less than 2 hours", test: (h: number) => h < 2 },
  { id: "medium", label: "2–10 hours", test: (h: number) => h >= 2 && h <= 10 },
  { id: "long", label: "More than 10 hours", test: (h: number) => h > 10 },
] as const;

const sortOptions = ["Most Relevant", "Highest Rated", "Title (A–Z)"] as const;

const featuredCategories = ["Data Science", "Artificial Intelligence", "Programming", "Business", "Design"];

export default function SearchPage() {
  const { role } = useSession();
  return (
    <SharedShell>
      <Suspense>
        <SearchContent key={role} role={role} />
      </Suspense>
    </SharedShell>
  );
}

function tokensOf(query: string) {
  return query.toLowerCase().split(/\s+/).filter(Boolean);
}

function ratingOf(result: SearchResult) {
  const star = result.details?.find((d) => d.icon === "star")?.text ?? result.meta.find((m) => m.startsWith("★"));
  return star ? parseFloat(star.replace("★", "")) || 0 : 0;
}

function toggle<T>(set: Set<T>, value: T) {
  const next = new Set(set);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
}

function countBy<K>(items: SearchResult[], key: (r: SearchResult) => K | undefined) {
  const counts = new Map<K, number>();
  for (const item of items) {
    const value = key(item);
    if (value !== undefined) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return counts;
}

function SearchContent({ role }: { role: Role }) {
  const scope = searchScopes[role];
  const router = useRouter();
  const params = useSearchParams();
  const initialQuery = params.get("q") ?? scope.suggestedQuery;

  const [input, setInput] = useState(initialQuery);
  const [query, setQuery] = useState(initialQuery);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [exactPhrase, setExactPhrase] = useState(false);
  const [titlesOnly, setTitlesOnly] = useState(false);
  const [types, setTypes] = useState<Set<SearchResultType>>(new Set());
  const [categories, setCategories] = useState<Set<string>>(new Set());
  const [levels, setLevels] = useState<Set<string>>(new Set());
  const [durations, setDurations] = useState<Set<string>>(new Set());
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [sort, setSort] = useState<(typeof sortOptions)[number]>("Most Relevant");
  const [page, setPage] = useState(1);
  const [saved, setSaved] = useState<Set<string>>(new Set());

  const matched = useMemo(() => {
    const phrase = query.trim().toLowerCase();
    const tokens = tokensOf(query);
    return scope.results.filter((r) => {
      const haystack = (titlesOnly ? r.title : [r.title, r.description, r.category, r.type, ...r.meta, ...(r.details ?? []).map((d) => d.text)].join(" ")).toLowerCase();
      if (!phrase) return true;
      return exactPhrase ? haystack.includes(phrase) : tokens.every((t) => haystack.includes(t));
    });
  }, [scope, query, exactPhrase, titlesOnly]);

  const typeCounts = useMemo(() => countBy(matched, (r) => r.type), [matched]);
  const categoryCounts = useMemo(() => {
    const rank = (name: string) => {
      const i = featuredCategories.indexOf(name);
      return i === -1 ? featuredCategories.length : i;
    };
    return [...countBy(matched, (r) => r.category)].sort((a, b) => rank(a[0]) - rank(b[0]) || b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [matched]);
  const levelCounts = useMemo(() => countBy(matched, (r) => r.level), [matched]);
  const durationCounts = useMemo(
    () => countBy(matched, (r) => (r.durationHours === undefined ? undefined : durationBuckets.find((b) => b.test(r.durationHours!))?.id)),
    [matched],
  );

  const filtered = matched.filter(
    (r) =>
      (types.size === 0 || types.has(r.type)) &&
      (categories.size === 0 || categories.has(r.category)) &&
      (levels.size === 0 || (r.level !== undefined && levels.has(r.level))) &&
      (durations.size === 0 ||
        (r.durationHours !== undefined && durationBuckets.some((b) => durations.has(b.id) && b.test(r.durationHours!)))),
  );
  const sorted =
    sort === "Title (A–Z)"
      ? [...filtered].sort((a, b) => a.title.localeCompare(b.title))
      : sort === "Highest Rated"
        ? [...filtered].sort((a, b) => ratingOf(b) - ratingOf(a))
        : filtered;

  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageItems = sorted.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function runSearch(event: FormEvent) {
    event.preventDefault();
    const value = input.trim();
    setQuery(value);
    setPage(1);
    router.replace(`/search?q=${encodeURIComponent(value)}`);
  }

  function clearFilters() {
    setTypes(new Set());
    setCategories(new Set());
    setLevels(new Set());
    setDurations(new Set());
    setPage(1);
  }

  const singleType = types.size === 1 ? [...types][0] : null;
  const shownCategories = showAllCategories ? categoryCounts : categoryCounts.slice(0, 5);
  const hasLevels = levelCounts.size > 0;
  const hasDurations = scope.results.some((r) => r.durationHours !== undefined);

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className={cn("text-[36px] font-extrabold leading-tight tracking-tight", NAVY)}>Search</h1>
          <p className="mt-1 text-base text-[#4b5a7a]">Find courses, lessons, assignments, instructors, and more.</p>
        </div>
        <button
          type="button"
          onClick={() => setAdvancedOpen((v) => !v)}
          aria-expanded={advancedOpen}
          className="flex items-center gap-2 self-start text-base font-medium text-[#1a3fb8] hover:text-[#1a5cff] sm:mt-5"
        >
          <SlidersHorizontal className="h-5 w-5" />
          Advanced Search
        </button>
      </div>

      <form onSubmit={runSearch} className="flex flex-col gap-3 sm:flex-row" role="search">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 text-[#1f3a9f]" />
          <input
            type="search"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Search courses, lessons, assignments…"
            aria-label="Search query"
            className="h-[50px] w-full rounded-md border border-[#b9cdf5] bg-white pl-14 pr-12 text-lg text-[#0d1b52] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20 [&::-webkit-search-cancel-button]:hidden"
          />
          {input && (
            <button
              type="button"
              onClick={() => setInput("")}
              className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[#1f2f5c] hover:bg-slate-100"
              aria-label="Clear search"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
        <button type="submit" className="h-[50px] rounded-md bg-[#1a5cff] px-16 text-lg font-medium text-white hover:bg-[#1450e6]">
          Search
        </button>
      </form>

      {advancedOpen && (
        <div className="flex flex-wrap items-center gap-6 rounded-md border border-[#e3e9f5] bg-[#f7f9ff] px-4 py-3 text-[15px] text-[#1f2f5c]">
          <span className={cn("font-semibold", NAVY)}>Advanced options:</span>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={exactPhrase} onChange={(e) => { setExactPhrase(e.target.checked); setPage(1); }} className="h-4 w-4 accent-[#1a5cff]" />
            Match exact phrase
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={titlesOnly} onChange={(e) => { setTitlesOnly(e.target.checked); setPage(1); }} className="h-4 w-4 accent-[#1a5cff]" />
            Search titles only
          </label>
        </div>
      )}

      <div className="flex gap-2.5 overflow-x-auto border-b border-[#e3e9f5] pb-4 no-scrollbar">
        <TypeChip label={`All (${matched.length})`} active={types.size === 0} onClick={() => { setTypes(new Set()); setPage(1); }} />
        {scope.types.map((type) => (
          <TypeChip
            key={type}
            label={`${typePlural[type]} (${typeCounts.get(type) ?? 0})`}
            active={singleType === type}
            onClick={() => { setTypes(new Set([type])); setPage(1); }}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[262px_minmax(0,1fr)]">
        <aside className="h-fit rounded-lg border border-[#e3e9f5] bg-white p-4 shadow-[0_1px_3px_rgba(13,27,82,0.05)]">
          <div className="flex items-center justify-between">
            <h2 className={cn("text-lg font-bold", NAVY)}>Filters</h2>
            <button type="button" onClick={clearFilters} className="text-[15px] font-medium text-[#1a3fb8] hover:text-[#1a5cff]">
              Clear All
            </button>
          </div>

          <FilterGroup title="Content Type">
            {scope.types.map((type) => (
              <FilterOption
                key={type}
                label={typePlural[type]}
                count={typeCounts.get(type) ?? 0}
                checked={types.has(type)}
                onChange={() => { setTypes((s) => toggle(s, type)); setPage(1); }}
              />
            ))}
          </FilterGroup>

          {categoryCounts.length > 0 && (
            <FilterGroup title="Category">
              {shownCategories.map(([value, count]) => (
                <FilterOption
                  key={value}
                  label={value}
                  count={count}
                  checked={categories.has(value)}
                  onChange={() => { setCategories((s) => toggle(s, value)); setPage(1); }}
                />
              ))}
              {categoryCounts.length > 5 && (
                <button
                  type="button"
                  onClick={() => setShowAllCategories((v) => !v)}
                  className="mt-1 flex items-center gap-1.5 text-[15px] text-[#1f2f5c] hover:text-[#1a5cff]"
                >
                  {showAllCategories ? "Show less" : "Show more"}
                  <ChevronDown className={cn("h-4 w-4 transition-transform", showAllCategories && "rotate-180")} />
                </button>
              )}
            </FilterGroup>
          )}

          {hasLevels && (
            <FilterGroup title="Level">
              {(["Beginner", "Intermediate", "Advanced"] as const).map((value) => (
                <FilterOption
                  key={value}
                  label={value}
                  count={levelCounts.get(value) ?? 0}
                  checked={levels.has(value)}
                  onChange={() => { setLevels((s) => toggle(s, value)); setPage(1); }}
                />
              ))}
            </FilterGroup>
          )}

          {hasDurations && (
            <FilterGroup title="Duration">
              {durationBuckets.map((bucket) => (
                <FilterOption
                  key={bucket.id}
                  label={bucket.label}
                  count={durationCounts.get(bucket.id) ?? 0}
                  checked={durations.has(bucket.id)}
                  onChange={() => { setDurations((s) => toggle(s, bucket.id)); setPage(1); }}
                />
              ))}
            </FilterGroup>
          )}
        </aside>

        <div className="min-w-0">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className={cn("text-xl font-bold", NAVY)}>{query ? <>Search Results for &ldquo;{query}&rdquo;</> : "All accessible content"}</h2>
              <p className="mt-0.5 text-[15px] text-[#4b5a7a]">Found {sorted.length} results</p>
            </div>
            <div className="relative sm:w-[214px]">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as (typeof sortOptions)[number])}
                aria-label="Sort results"
                className="h-10 w-full appearance-none rounded-md border border-[#cfd8e8] bg-white pl-4 pr-10 text-[15px] text-[#0d1b52] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20"
              >
                {sortOptions.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3d4b6b]" />
            </div>
          </div>

          {pageItems.length === 0 ? (
            <div className="mt-4 flex flex-col items-center rounded-lg border border-dashed border-[#cfd8e8] bg-white px-6 py-14 text-center">
              <SearchX className="h-10 w-10 text-[#b9cdf5]" />
              <p className={cn("mt-3 font-semibold", NAVY)}>No results found</p>
              <p className="mt-1 max-w-sm text-sm text-[#4b5a7a]">Try different keywords or clear some filters.</p>
            </div>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {pageItems.map((result) => (
                <ResultCard
                  key={result.id}
                  result={result}
                  saved={saved.has(result.id)}
                  onToggleSave={() => setSaved((s) => toggle(s, result.id))}
                />
              ))}
            </ul>
          )}

          {sorted.length > 0 && (
            <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
              <Pagination page={currentPage} pageCount={pageCount} onChange={setPage} />
              <p className="text-[15px] text-[#4b5a7a]">
                Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, sorted.length)} of {sorted.length} results
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function TypeChip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "h-11 flex-none whitespace-nowrap rounded-lg border px-6 text-[15px] transition-colors",
        active
          ? "border-[#cfdcf5] border-b-[3px] border-b-[#1a5cff] bg-[#e3ecfd] font-semibold text-[#1a3fb8]"
          : "border-[#e3e9f5] bg-[#f3f6fb] text-[#1f2f5c] hover:bg-[#e9effa]",
      )}
    >
      {label}
    </button>
  );
}

function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  const id = `filter-${title.toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <div role="group" aria-labelledby={id} className="mt-4 border-t border-[#e9eef7] pt-4 [&:nth-child(2)]:mt-5 [&:nth-child(2)]:border-t-0 [&:nth-child(2)]:pt-0">
      <h3 id={id} className={cn("mb-2 text-base font-bold", NAVY)}>
        {title}
      </h3>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
}

function FilterOption({ label, count, checked, onChange }: { label: string; count: number; checked: boolean; onChange: () => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-[15px] text-[#1f2f5c]">
      <input type="checkbox" checked={checked} onChange={onChange} className="h-[18px] w-[18px] rounded border-[#b6c2d8] accent-[#1a5cff]" />
      <span className="flex-1">{label}</span>
      <span className="text-[#3d4b6b]">{count}</span>
    </label>
  );
}

function ResultCard({ result, saved, onToggleSave }: { result: SearchResult; saved: boolean; onToggleSave: () => void }) {
  const thumb = result.thumb ?? typeThumb[result.type];
  const TileIcon = typeTileIcon[result.type] ?? Library;
  const primary = result.type === "Course";

  return (
    <li className="flex flex-col gap-4 rounded-lg border border-[#e3e9f5] bg-white p-4 shadow-[0_1px_3px_rgba(13,27,82,0.05)] sm:flex-row sm:items-center">
      {thumb ? (
        <SearchThumbnail kind={thumb} name={result.title} />
      ) : (
        <span className="flex h-[88px] w-[108px] flex-none items-center justify-center rounded-lg bg-[#e6effd] text-[#1a5cff]">
          <TileIcon className="h-9 w-9" />
        </span>
      )}

      <div className="min-w-0 flex-1">
        <span className="inline-block rounded bg-[#e6effd] px-2 py-0.5 text-[13px] font-medium text-[#1a3fb8]">{result.type}</span>
        <h3 className={cn("mt-1 text-[17px] font-bold leading-snug", NAVY)}>{result.title}</h3>
        <p className="mt-0.5 text-sm leading-snug text-[#4b5a7a]">{result.description}</p>
        <div className="mt-2 flex flex-wrap items-center gap-y-1 text-sm text-[#3d4b6b]">
          {result.details
            ? result.details.map((detail, i) => {
                const Icon = detailIcons[detail.icon];
                return (
                  <span key={i} className="flex items-center">
                    {i > 0 && <span className="mx-3 h-4 w-px bg-[#d5dcea]" aria-hidden="true" />}
                    <span className={cn("flex items-center gap-1.5", detail.tone === "danger" && "font-medium text-[#dc2626]")}>
                      <Icon
                        className={cn(
                          "h-4 w-4",
                          detail.icon === "star" ? "fill-[#f5a623] text-[#f5a623]" : detail.tone === "danger" ? "text-[#dc2626]" : "text-[#4b5a7a]",
                        )}
                      />
                      {detail.text}
                    </span>
                  </span>
                );
              })
            : [result.due, ...result.meta].filter(Boolean).map((m, i) => (
                <span key={i} className="flex items-center">
                  {i > 0 && <span className="mx-3 h-4 w-px bg-[#d5dcea]" aria-hidden="true" />}
                  <span className={cn(m === result.due && "font-medium text-[#dc2626]")}>{m}</span>
                </span>
              ))}
        </div>
      </div>

      <div className="flex flex-none items-center gap-4 sm:self-start sm:pt-4">
        <Link
          href={result.href}
          className={cn(
            "flex h-10 min-w-[128px] items-center justify-center rounded-md px-5 text-[15px] font-medium",
            primary ? "bg-[#1a5cff] text-white hover:bg-[#1450e6]" : "border border-[#1a5cff] text-[#1a3fb8] hover:bg-[#eef3ff]",
          )}
        >
          {result.cta}
        </Link>
        <button
          type="button"
          onClick={onToggleSave}
          aria-pressed={saved}
          aria-label={saved ? `Remove ${result.title} from saved` : `Save ${result.title}`}
          className="text-[#1f2f5c] hover:text-[#1a5cff]"
        >
          <Bookmark className={cn("h-6 w-6", saved && "fill-[#1a5cff] text-[#1a5cff]")} />
        </button>
      </div>
    </li>
  );
}

function Pagination({ page, pageCount, onChange }: { page: number; pageCount: number; onChange: (page: number) => void }) {
  const windowStart = Math.max(1, Math.min(page - 2, pageCount - 4));
  const pages = Array.from({ length: Math.min(5, pageCount) }, (_, i) => windowStart + i);
  const box = "flex h-10 w-10 items-center justify-center rounded-md border text-[15px] font-medium";

  return (
    <nav className="flex items-center gap-2" aria-label="Pagination">
      {page > 1 && (
        <button type="button" onClick={() => onChange(page - 1)} className={cn(box, "border-[#d5dcea] bg-white text-[#1f2f5c] hover:bg-[#f5f8ff]")} aria-label="Previous page">
          <ChevronLeft className="h-4 w-4" />
        </button>
      )}
      {pages.map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          aria-current={n === page ? "page" : undefined}
          className={cn(box, n === page ? "border-[#1a5cff] bg-[#1a5cff] text-white" : "border-[#d5dcea] bg-white text-[#1f2f5c] hover:bg-[#f5f8ff]")}
        >
          {n}
        </button>
      ))}
      {windowStart + pages.length - 1 < pageCount && (
        <span className={cn(box, "border-[#d5dcea] bg-white text-[#1f2f5c]")} aria-hidden="true">
          …
        </span>
      )}
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page === pageCount}
        className={cn(box, "border-[#d5dcea] bg-white text-[#1f2f5c] hover:bg-[#f5f8ff] disabled:opacity-40")}
        aria-label="Next page"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}
