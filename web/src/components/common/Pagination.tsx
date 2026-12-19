"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  from: number;
  to: number;
  total: number;
  itemLabel?: string;
  rowsPerPage?: number;
  onRowsPerPageChange?: (rows: number) => void;
  rowsPerPageOptions?: number[];
  rowsPerPagePreLabel?: string;
  rowsPerPagePostLabel?: string;
}

function getPageList(page: number, totalPages: number): (number | "ellipsis")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = new Set<number>([1, 2, totalPages - 1, totalPages, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const result: (number | "ellipsis")[] = [];
  sorted.forEach((p, idx) => {
    if (idx > 0 && p - (sorted[idx - 1] as number) > 1) {
      result.push("ellipsis");
    }
    result.push(p);
  });
  return result;
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
  from,
  to,
  total,
  itemLabel = "items",
  rowsPerPage,
  onRowsPerPageChange,
  rowsPerPageOptions = [10, 25, 50],
  rowsPerPagePreLabel = "Rows per page",
  rowsPerPagePostLabel,
}: PaginationProps) {
  const pageList = getPageList(page, totalPages);

  return (
    <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <p className="text-sm text-slate-500">
        Showing {from.toLocaleString()}–{to.toLocaleString()} of {total.toLocaleString()} {itemLabel}
      </p>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onPageChange(Math.max(1, page - 1))}
            disabled={page === 1}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Previous page"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          {pageList.map((p, idx) =>
            p === "ellipsis" ? (
              <span key={`e-${idx}`} className="px-1.5 text-sm text-slate-400">
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange(p)}
                className={cn(
                  "flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-sm font-medium",
                  p === page
                    ? "bg-brand-600 text-white"
                    : "text-slate-500 hover:bg-slate-50",
                )}
              >
                {p}
              </button>
            ),
          )}
          <button
            type="button"
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            disabled={page === totalPages}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Next page"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        {rowsPerPage !== undefined && onRowsPerPageChange && (
          <div className="hidden items-center gap-2 sm:flex">
            {rowsPerPagePreLabel && <span className="text-sm text-slate-500">{rowsPerPagePreLabel}</span>}
            <select
              value={rowsPerPage}
              onChange={(e) => onRowsPerPageChange(Number(e.target.value))}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-sm text-slate-600 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
            >
              {rowsPerPageOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            {rowsPerPagePostLabel && <span className="text-sm text-slate-500">{rowsPerPagePostLabel}</span>}
          </div>
        )}
      </div>
    </div>
  );
}
