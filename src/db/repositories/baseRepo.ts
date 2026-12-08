"use client";

import { useLiveQuery } from "dexie-react-hooks";
export * from "./meta";

/**
 * SSR-safe wrapper around Dexie's useLiveQuery so Next.js build prerendering never crashes.
 */
export function useSafeLiveQuery<T>(
  querier: () => Promise<T> | T,
  deps: unknown[] = [],
  fallback?: T
): T | undefined {
  return useLiveQuery(async () => {
    if (typeof indexedDB === "undefined") return fallback;
    return await querier();
  }, deps, fallback);
}
