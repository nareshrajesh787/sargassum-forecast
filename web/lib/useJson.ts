"use client";
import { useEffect, useState } from "react";

export type Loadable<T> = { state: "loading" } | { state: "error"; message: string } | { state: "ready"; data: T };

const inflight = new Map<string, { at: number; p: Promise<unknown> }>();

function load<T>(path: string): Promise<T> {
  const hit = inflight.get(path);
  if (hit && Date.now() - hit.at < 30000) return hit.p as Promise<T>;
  const p = fetch(path, { cache: "no-store" }).then(async (r) => {
    if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
    return (await r.json()) as T;
  });
  inflight.set(path, { at: Date.now(), p });
  p.catch(() => inflight.delete(path));
  return p;
}

/** Fetch a static API file with explicit loading / error states (no silent fallbacks). Shared by pages so one file loads once. */
export function useJson<T>(path: string): Loadable<T> {
  const [v, setV] = useState<Loadable<T>>({ state: "loading" });
  useEffect(() => {
    let alive = true;
    load<T>(path)
      .then((data) => alive && setV({ state: "ready", data }))
      .catch((e: unknown) => alive && setV({ state: "error", message: e instanceof Error ? e.message : String(e) }));
    return () => { alive = false; };
  }, [path]);
  return v;
}
