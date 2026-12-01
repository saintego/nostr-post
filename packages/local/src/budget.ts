/**
 * Storage budget (#455): how much each category of the offline cache may take, and which events
 * to evict when one is over: least recently read first. The user's own events and what they
 * point to are evicted only once at least `MIN_COPIES` relays are known to hold them; drafts and
 * the outbox live in their own storage and aren't touched.
 */

import type { CachedRecord, CategoryUsage, Usage } from './cacheBackend';
import type { CacheStore } from './cacheStore';
import { KEEP_CATEGORIES, type KeepCategory } from './keepPlan';

/** Bytes each category may take; a category left out has no limit */
export type StorageBudget = Partial<Record<KeepCategory, number>>;

const MB = 1024 * 1024;

/** Relays that must hold an own or referenced event before the cache may drop its copy */
export const MIN_COPIES = 2;

/** How the total is shared between the categories */
export const BUDGET_SHARES: Readonly<Record<KeepCategory, number>> = {
  own: 0.3,
  referenced: 0.15,
  followed: 0.25,
  conversation: 0.1,
  seen: 0.2,
};

export interface BudgetFromQuotaOptions {
  /** Share of the site's quota the cache may take; default 0.1 (the rest is the app's) */
  share?: number;
  /** Bounds of the total, in bytes: default 20 MB to 200 MB */
  min?: number;
  max?: number;
}

/**
 * A budget from what the browser lets the site store (`navigator.storage.estimate().quota`):
 * a share of it, kept between `min` and `max`, split by `BUDGET_SHARES`; 50 MB in all when the
 * quota is unknown
 */
export function budgetFromQuota(
  quota: number | undefined,
  options: BudgetFromQuotaOptions = {}
): StorageBudget {
  const min = options.min ?? 20 * MB;
  const max = options.max ?? 200 * MB;
  const total =
    quota === undefined ? 50 * MB : Math.min(max, Math.max(min, quota * (options.share ?? 0.1)));
  return Object.fromEntries(
    KEEP_CATEGORIES.map((c) => [c, Math.floor(total * BUDGET_SHARES[c])])
  ) as StorageBudget;
}

/** Whether the cache may drop its copy: own and referenced events only when relays hold them */
export const isEvictable = (record: CachedRecord): boolean =>
  (record.category !== 'own' && record.category !== 'referenced') ||
  (record.seenOn?.length ?? 0) >= MIN_COPIES;

/**
 * A category's records to evict so it fits `limit`: from `lru` (least recently read first),
 * skipping what isn't evictable. It may stay over when the rest has no other copy.
 */
export function evictionPlan(
  lru: readonly CachedRecord[],
  usage: CategoryUsage,
  limit: number
): CachedRecord[] {
  const evict: CachedRecord[] = [];
  let bytes = usage.bytes;
  for (const record of lru) {
    if (bytes <= limit) break;
    if (!isEvictable(record)) continue;
    evict.push(record);
    bytes -= record.size;
  }
  return evict;
}

/** A category's records the user may free (confirmed in the storage manager) */
export const evictableIn = (lru: readonly CachedRecord[]): CachedRecord[] =>
  lru.filter(isEvictable);

/** Categories over their limit */
export const overBudget = (usage: Usage, budget: StorageBudget): KeepCategory[] =>
  KEEP_CATEGORIES.filter((c) => budget[c] !== undefined && usage[c].bytes > (budget[c] ?? 0));

export interface Freed {
  count: number;
  bytes: number;
}

/** Removes `records` from the cache */
export async function evict(store: CacheStore, records: readonly CachedRecord[]): Promise<Freed> {
  await store.backend.remove(records.map((r) => r.key));
  return { count: records.length, bytes: records.reduce((sum, r) => sum + r.size, 0) };
}

/** Makes the cache fit `budget`, least recently read first; what was freed */
export async function applyBudget(store: CacheStore, budget: StorageBudget): Promise<Freed> {
  const usage = await store.backend.usage();
  const freed: Freed = { count: 0, bytes: 0 };
  for (const category of overBudget(usage, budget)) {
    const lru = await store.backend.leastRecentlyUsed(category);
    const done = await evict(store, evictionPlan(lru, usage[category], budget[category] ?? 0));
    freed.count += done.count;
    freed.bytes += done.bytes;
  }
  return freed;
}
