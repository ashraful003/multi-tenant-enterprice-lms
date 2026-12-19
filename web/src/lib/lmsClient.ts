"use client";

import { useCallback, useEffect, useState } from "react";

export class LmsError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

/** Calls the training API through this site and unwraps its `{ success, data }` envelope. */
export async function lms<T = unknown>(path: string, init: { method?: string; body?: unknown; keepalive?: boolean } = {}): Promise<T> {
  const res = await fetch(`/api/lms/${path}`, {
    method: init.method || (init.body === undefined ? "GET" : "POST"),
    headers: init.body === undefined ? undefined : { "content-type": "application/json" },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
    keepalive: init.keepalive, // lets a last report leave as the tab closes
  }).catch(() => null);
  if (!res) throw new LmsError("Can't reach the server. Check your connection.", 0);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new LmsError(json.message || json.error || "Something went wrong.", res.status, json.error?.code, json.error?.details);
  return json.data as T;
}

export function useLms<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    if (!path) return;
    try {
      setData(await lms<T>(path));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [path]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { data, error, reload, setData };
}

export const formatDuration = (seconds: number) => {
  const minutes = Math.round(seconds / 60);
  return minutes < 60 ? `${Math.max(1, minutes)} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
};

export const formatDate = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "";
