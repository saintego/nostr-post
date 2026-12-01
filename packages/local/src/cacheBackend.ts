/**
 * Where a cache keeps its records: the interface every backend implements (IndexedDB in `/idb`,
 * memory here; a private Evolu store later, Local 7), and the record it keeps.
 */

import type { FetchFilter, SignedEvent } from '@nostr-post/signer';
import { KEEP_CATEGORIES, type KeepCategory } from './keepPlan';

/** A kept event */
export interface CachedRecord {
  /** `versionKey(event)`: one record per replaceable or addressable event */
  key: string;
  event: SignedEvent;
  category: KeepCategory;
  /** When it was stored, and last read (seconds) */
  storedAt: number;
  usedAt: number;
  /** About how many bytes it takes */
  size: number;
  /**
   * Relays known to hold it (own and referenced events): seen there on a read or by relay
   * health. An own event held by at least `MIN_COPIES` relays may be evicted.
   */
  seenOn?: string[];
}

export interface CategoryUsage {
  count: number;
  bytes: number;
}

export type Usage = Record<KeepCategory, CategoryUsage>;

/** Where the cache keeps its records */
export interface CacheBackend {
  /** Records that may match the filter (a backend may narrow by its indexes); the cache filters exactly */
  candidates: (filter: FetchFilter) => Promise<CachedRecord[]>;
  get: (key: string) => Promise<CachedRecord | undefined>;
  put: (record: CachedRecord) => Promise<void>;
  remove: (keys: string[]) => Promise<void>;
  /** How many records and bytes each category holds (without returning the records) */
  usage: () => Promise<Usage>;
  /** A category's records, least recently read first (oldest stored on a tie) */
  leastRecentlyUsed: (category: KeepCategory) => Promise<CachedRecord[]>;
  /** Notes the records were read at `at` */
  touch: (keys: string[], at: number) => Promise<void>;
}

/** Usage with every category at zero */
export const emptyUsage = (): Usage =>
  Object.fromEntries(KEEP_CATEGORIES.map((c) => [c, { count: 0, bytes: 0 }])) as Usage;

/** Adds a record to usage */
export const addUsage = (usage: Usage, record: CachedRecord): Usage => ({
  ...usage,
  [record.category]: {
    count: usage[record.category].count + 1,
    bytes: usage[record.category].bytes + record.size,
  },
});

/** Least recently read first, oldest stored on a tie */
export const byLeastRecentUse = (a: CachedRecord, b: CachedRecord): number =>
  a.usedAt - b.usedAt || a.storedAt - b.storedAt;

/** Records in memory (tests, servers) */
export function memoryCacheBackend(): CacheBackend {
  const records = new Map<string, CachedRecord>();
  return {
    candidates: async () => [...records.values()],
    get: async (key) => records.get(key),
    put: async (record) => {
      records.set(record.key, record);
    },
    remove: async (keys) => {
      for (const key of keys) records.delete(key);
    },
    usage: async () => [...records.values()].reduce(addUsage, emptyUsage()),
    leastRecentlyUsed: async (category) =>
      [...records.values()].filter((r) => r.category === category).sort(byLeastRecentUse),
    touch: async (keys, at) => {
      for (const key of keys) {
        const record = records.get(key);
        if (record) records.set(key, { ...record, usedAt: at });
      }
    },
  };
}
