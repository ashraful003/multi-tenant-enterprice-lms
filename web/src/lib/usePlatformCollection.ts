"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { useSession } from "@/components/providers/SessionProvider";
import {
  collectionMemory as memory,
  getCollectionStorage,
  removeCollectionStorage,
  setCollectionStorage,
  type StoredRecord,
} from "@/lib/platformCache";

// Client side of the Platform Admin store (/api/platform/store/[collection]).
// `usePlatformCollection` behaves like `useState<T[]>` — screens update the
// array as usual — and every change is diffed and saved to the local server.
//
// Loaded collections are cached in localStorage and memory per signed-in account,
// so screens load instantly (< 0.2s) without blocking spinners, while a fresh copy
// syncs quietly with the local server in the background.
//
// Many records are shared with other accounts (another admin, a trainer, the Platform Admin),
// so an open screen also re-syncs when its tab comes back into view and every
// LIVE_SYNC_MS while visible — never over changes the screen has not saved yet.

export type LoadStatus = "loading" | "ready" | "error";

interface Synced<T> {
  ref: T;
  /** JSON of `ref`, worked out only when it's needed to compare a change */
  json?: string;
  sort: number;
}

const inFlight = new Map<string, Promise<StoredRecord<unknown>[]>>();

function fetchRecords<T>(key: string, collection: string): Promise<StoredRecord<T>[]> {
  let request = inFlight.get(key);
  if (!request) {
    request = fetch(`/api/platform/store/${encodeURIComponent(collection)}`, { cache: "no-store" })
      .then((res) => res.json() as Promise<{ ok: boolean; records?: StoredRecord<unknown>[] }>)
      .then((json) => {
        if (!json.ok || !json.records) throw new Error("load failed");
        memory.set(key, json.records);
        setCollectionStorage(key, json.records);
        return json.records;
      })
      .finally(() => inFlight.delete(key));
    inFlight.set(key, request);
  }
  return request as Promise<StoredRecord<T>[]>;
}

const idOf = (item: unknown, index: number) => {
  const id = (item as { id?: unknown } | null)?.id;
  return id === undefined || id === null ? `idx-${index}` : String(id);
};

const toSynced = <T,>(records: StoredRecord<T>[]) => new Map(records.map((r) => [r.id, { ref: r.data, sort: r.sort } as Synced<T>]));

const SORT_STEP = 1000;
const LIVE_SYNC_MS = 20_000;

export function usePlatformCollection<T>(collection: string): [T[], Dispatch<SetStateAction<T[]>>, LoadStatus, () => Promise<void>] {
  const { user, isSignedIn } = useSession();
  // until the session is restored the provider only has a placeholder account: don't load under it
  const key = isSignedIn ? `${user.email.toLowerCase()}|${collection}` : "";

  // Check in-memory cache, then localStorage cache
  let cached = key ? (memory.get(key) as StoredRecord<T>[] | undefined) : undefined;
  if (!cached && key && typeof window !== "undefined") {
    const stored = getCollectionStorage<T>(key);
    if (stored) {
      memory.set(key, stored as StoredRecord<unknown>[]);
      cached = stored;
    }
  }

  const [items, setItems] = useState<T[]>(() => (cached ? cached.map((r) => r.data) : []));
  const [status, setStatus] = useState<LoadStatus>(cached ? "ready" : "loading");
  const synced = useRef(cached ? toSynced(cached) : new Map<string, Synced<T>>());
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  // the list as last received from the server; anything else means the screen has made local edits
  const baseline = useRef<T[] | null>(cached ? cached.map((r) => r.data) : null);
  // which account|collection the data on screen belongs to (null while nothing is loaded)
  const loadedKey = useRef<string | null>(cached ? key : null);
  const currentKey = useRef(key);
  currentKey.current = key;
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const apply = useCallback((forKey: string, records: StoredRecord<T>[]) => {
    const list = records.map((r) => r.data);
    synced.current = toSynced(records);
    baseline.current = list;
    loadedKey.current = forKey;
    setItems(list);
    setStatus("ready");
    setCollectionStorage(forKey, records);
  }, []);

  const load = useCallback(
    async (force = false) => {
      if (!key) return;
      let known = memory.get(key) as StoredRecord<T>[] | undefined;
      if (!known && typeof window !== "undefined") {
        const stored = getCollectionStorage<T>(key);
        if (stored) {
          memory.set(key, stored as StoredRecord<unknown>[]);
          known = stored;
        }
      }
      if (loadedKey.current !== key) {
        if (known && !force) {
          // show what we already have for this account, then refresh quietly
          apply(key, known);
        } else {
          // another account's (or no) data is on screen: clear it before loading
          loadedKey.current = null;
          baseline.current = null;
          synced.current = new Map();
          setItems([]);
          setStatus("loading");
        }
      } else if (force) {
        setStatus("loading");
      }
      try {
        const before = loadedKey.current === key && !force ? JSON.stringify(memory.get(key) ?? null) : null;
        const fresh = await fetchRecords<T>(key, collection);
        if (currentKey.current !== key) return; // the account changed while loading
        setCollectionStorage(key, fresh);
        // nothing changed since the screen last saw it: keep the current objects (no re-render)
        if (before !== null && before === JSON.stringify(fresh) && itemsRef.current === baseline.current) return;
        // never overwrite changes the screen made while the refresh was on its way
        if (force || loadedKey.current !== key || itemsRef.current === baseline.current) apply(key, fresh);
      } catch {
        if (currentKey.current === key && (loadedKey.current !== key || force)) setStatus("error");
      }
    },
    [key, collection, apply],
  );

  useEffect(() => {
    void load();
  }, [load]);

  // Pick up changes other accounts made to shared records while this screen is open.
  useEffect(() => {
    if (!key) return;
    const sync = () => {
      if (document.visibilityState === "visible") void load();
    };
    const timer = window.setInterval(sync, LIVE_SYNC_MS);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("focus", sync);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("focus", sync);
    };
  }, [key, load]);

  // Push every change to the server once React has committed it.
  useEffect(() => {
    // only save data that belongs to the account and collection it was loaded for
    if (status !== "ready" || loadedKey.current !== key) return;
    const prev = synced.current;
    const next = new Map<string, Synced<T>>();
    const upserts: { id: string; sort: number; data: T }[] = [];

    // known sort keys of the current list, used to place new items between neighbours
    const ids = items.map(idOf);
    const known = ids.map((id) => prev.get(id)?.sort);
    for (let i = 0; i < items.length; i++) {
      const id = ids[i];
      const item = items[i];
      const old = prev.get(id);
      let sort = known[i];
      if (sort === undefined) {
        const before = i > 0 ? known[i - 1] : undefined;
        let after: number | undefined;
        for (let j = i + 1; j < items.length; j++) {
          if (known[j] !== undefined) {
            after = known[j];
            break;
          }
        }
        sort = before === undefined
          ? (after === undefined ? 0 : after - SORT_STEP)
          : after === undefined ? before + SORT_STEP : (before + after) / 2;
        known[i] = sort;
      }
      if (old && old.ref === item) {
        next.set(id, old.sort === sort ? old : { ...old, sort });
        continue;
      }
      const json = JSON.stringify(item);
      next.set(id, { ref: item, json, sort });
      if (!old || (old.json ?? JSON.stringify(old.ref)) !== json) upserts.push({ id, sort, data: item });
    }
    const deletes = Array.from(prev.keys()).filter((id) => !next.has(id));
    synced.current = next;
    // keep in-memory and localStorage copy in step, so coming back to this screen shows latest data instantly
    const nextRecords = items.map((item, i) => ({ id: ids[i], sort: next.get(ids[i])!.sort, data: item }));
    memory.set(key, nextRecords);
    setCollectionStorage(key, nextRecords);
    if (!upserts.length && !deletes.length) return;

    queue.current = queue.current
      .then(() =>
        fetch(`/api/platform/store/${encodeURIComponent(collection)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ upserts, deletes }),
        }),
      )
      .then((res) => {
        // saved: what is on screen is now the server copy, so later syncs may update it again
        if (res.ok && currentKey.current === key && itemsRef.current === items) baseline.current = items;
      })
      .catch((err) => console.error(`Could not save ${collection}:`, err));
  }, [items, status, collection, key]);

  const reset = useCallback(async () => {
    await queue.current;
    await fetch(`/api/platform/store/${encodeURIComponent(collection)}`, { method: "DELETE" });
    memory.delete(key);
    removeCollectionStorage(key);
    await load(true);
  }, [collection, key, load]);

  return [items, setItems, status, reset];
}

/** A single settings-like document stored as one record (id "doc"). */
export function usePlatformDoc<T extends object>(
  collection: string,
  fallback: T,
): [T, Dispatch<SetStateAction<T>>, LoadStatus] {
  const [list, setList, status] = usePlatformCollection<T & { id: string }>(collection);
  const doc = useMemo(() => {
    if (!list[0]) return fallback;
    const { id: _id, ...rest } = list[0];
    return rest as unknown as T;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list]);
  const setDoc = useCallback<Dispatch<SetStateAction<T>>>(
    (update) =>
      setList((prev) => {
        const cur = prev[0] ? (({ id: _id, ...rest }) => rest as unknown as T)(prev[0]) : fallback;
        const value = typeof update === "function" ? (update as (p: T) => T)(cur) : update;
        return [{ ...value, id: "doc" }];
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setList],
  );
  return [doc, setDoc, status];
}

/** Combined status of several collections. */
export function combineStatus(...statuses: LoadStatus[]): LoadStatus {
  if (statuses.includes("error")) return "error";
  if (statuses.includes("loading")) return "loading";
  return "ready";
}


