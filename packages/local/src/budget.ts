/**
 * Storage budget (#455): how much each category of the offline cache may take, and which events
 * to evict when one is over: least recently read first. The user's own events are never evicted;
 * drafts and the outbox live in their own storage and aren't touched.
 */

import type { CachedRecord, CacheStore } from './cacheStore';
import type { KeepCategory } from './keepPlan';

/** Bytes each category may take; a category left out has no limit */
export type StorageBudget = Partial<Record<KeepCategory, number>>;

const MB = 1024 * 1024;

/** Default budget: followed authors 20 MB, conversations 10 MB, other events read 20 MB */
export const DEFAULT_BUDGET: StorageBudget = {
  followed: 20 * MB,
  conversation: 10 * MB,
  seen: 20 * MB,
};

/** Categories never evicted */
export const PROTECTED_CATEGORIES: readonly KeepCategory[] = ['own'];

export interface CategoryUsage {
  count: number;
  bytes: number;
}

/** How many events and bytes each category holds */
export function usageByCategory(
  records: readonly CachedRecord[]
): Record<KeepCategory, CategoryUsage> {
  const usage: Record<KeepCategory, CategoryUsage> = {
    own: { count: 0, bytes: 0 },
    followed: { count: 0, bytes: 0 },
    conversation: { count: 0, bytes: 0 },
    seen: { count: 0, bytes: 0 },
  };
  for (const r of records) {
    usage[r.category] = {
      count: usage[r.category].count + 1,
      bytes: usage[r.category].bytes + r.size,
    };
  }
  return usage;
}

/**
 * The records to evict so each category fits its budget: least recently read first (oldest
 * stored on a tie); never a protected category
 */
export function evictionPlan(
  records: readonly CachedRecord[],
  budget: StorageBudget = DEFAULT_BUDGET
): CachedRecord[] {
  const evict: CachedRecord[] = [];
  for (const [category, limit] of Object.entries(budget) as [KeepCategory, number][]) {
    if (PROTECTED_CATEGORIES.includes(category) || limit === undefined) continue;
    const inCategory = records
      .filter((r) => r.category === category)
      .sort((a, b) => a.usedAt - b.usedAt || a.storedAt - b.storedAt);
    let bytes = inCategory.reduce((sum, r) => sum + r.size, 0);
    for (const r of inCategory) {
      if (bytes <= limit) break;
      evict.push(r);
      bytes -= r.size;
    }
  }
  return evict;
}

/** The records of a category, for "free space" actions the user confirms; never protected ones */
export const recordsIn = (
  records: readonly CachedRecord[],
  category: KeepCategory
): CachedRecord[] =>
  PROTECTED_CATEGORIES.includes(category) ? [] : records.filter((r) => r.category === category);

export interface Freed {
  count: number;
  bytes: number;
}

/** Removes `records` from the cache */
export async function evict(store: CacheStore, records: readonly CachedRecord[]): Promise<Freed> {
  await store.backend.remove(records.map((r) => r.key));
  return { count: records.length, bytes: records.reduce((sum, r) => sum + r.size, 0) };
}

/** Makes the cache fit `budget`, evicting least recently read events; what was freed */
export async function applyBudget(
  store: CacheStore,
  budget: StorageBudget = DEFAULT_BUDGET
): Promise<Freed> {
  return evict(store, evictionPlan(await store.backend.all(), budget));
}
