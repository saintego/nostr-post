/**
 * The offline cache (#453): an event store keeping the events its keep plan names (own events,
 * followed authors, open conversations), only verified signed ones, in a backend (`/idb`:
 * IndexedDB; `memoryCacheBackend` for tests). Each record notes its category, size and last use,
 * for the storage budget (#455).
 */

import {
  type FetchFilter,
  fetchEvents,
  fetchUserRelays,
  type SignedEvent,
} from '@nostr-post/signer';
import { followsIn, type KeepCategory, type KeepPlan, keepCategory } from './keepPlan';
import { isEphemeral, isNewerVersion, versionKey } from './memoryStore';
import { type EventStore, fail, ok, selectEvents } from './store';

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
}

/** Where the cache keeps its records */
export interface CacheBackend {
  /** Records that may match the filter (a backend may narrow by its indexes); the cache filters exactly */
  candidates: (filter: FetchFilter) => Promise<CachedRecord[]>;
  get: (key: string) => Promise<CachedRecord | undefined>;
  put: (record: CachedRecord) => Promise<void>;
  remove: (keys: string[]) => Promise<void>;
  /** Every record (the storage budget) */
  all: () => Promise<CachedRecord[]>;
  /** Notes the records were read at `at` */
  touch: (keys: string[], at: number) => Promise<void>;
}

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
    all: async () => [...records.values()],
    touch: async (keys, at) => {
      for (const key of keys) {
        const record = records.get(key);
        if (record) records.set(key, { ...record, usedAt: at });
      }
    },
  };
}

export interface CacheStoreOptions {
  /** Which events to keep; a function, so it follows the signed-in user */
  plan: KeepPlan | (() => KeepPlan);
  /** Checks an event's id and signature; default nostr-tools' `verifyEvent`, loaded when first needed */
  verify?: (event: SignedEvent) => boolean | Promise<boolean>;
  /** Seconds now (tests) */
  now?: () => number;
}

export interface CacheStore extends EventStore {
  /** Removes events by id */
  remove: (ids: string[]) => Promise<void>;
  backend: CacheBackend;
}

const nowSeconds = (): number => Math.floor(Date.now() / 1000);

/** nostr-tools' check, loaded on first use so pages that never cache don't load it */
const verifySignature = async (event: SignedEvent): Promise<boolean> =>
  (await import('nostr-tools/pure')).verifyEvent(event);

/** The offline cache over `backend` */
export function cacheStore(backend: CacheBackend, options: CacheStoreOptions): CacheStore {
  const verify = options.verify ?? verifySignature;
  const now = options.now ?? nowSeconds;
  const listeners = new Set<{ filters: FetchFilter[]; onEvent: (e: SignedEvent) => void }>();
  // Module-local state: the user's follows from their cached follow list, by pubkey
  const follows = new Map<string, Promise<string[]>>();

  const cachedFollows = (pubkey: string): Promise<string[]> => {
    let found = follows.get(pubkey);
    if (!found) {
      found = backend
        .get(`3:${pubkey}`)
        .then((record) => (record ? followsIn(record.event) : []))
        .catch(() => []);
      follows.set(pubkey, found);
    }
    return found;
  };

  const planNow = async (): Promise<KeepPlan> => {
    const plan = typeof options.plan === 'function' ? options.plan() : options.plan;
    if (plan.follows || !plan.pubkey) return plan;
    return { ...plan, follows: await cachedFollows(plan.pubkey) };
  };

  const query = async (filters: FetchFilter[]): Promise<SignedEvent[]> => {
    const records = (await Promise.all(filters.map((f) => backend.candidates(f)))).flat();
    const events = selectEvents(
      records.map((r) => r.event),
      filters
    );
    const used = new Set(events.map((e) => e.id));
    await backend.touch(
      records.filter((r) => used.has(r.event.id)).map((r) => r.key),
      now()
    );
    return events;
  };

  /**
   * The record to store for `event`; undefined when it isn't kept (ephemeral, not in the plan,
   * already there or older), `invalid` when its signature doesn't check
   */
  const recordFor = async (event: SignedEvent): Promise<CachedRecord | 'invalid' | undefined> => {
    if (isEphemeral(event.kind)) return undefined;
    const category = keepCategory(event, await planNow());
    if (!category) return undefined;
    const key = versionKey(event);
    const current = await backend.get(key);
    if (current && (current.event.id === event.id || !isNewerVersion(event, current.event))) {
      return undefined;
    }
    if (!(await verify(event))) return 'invalid';
    const at = now();
    return { key, event, category, storedAt: at, usedAt: at, size: JSON.stringify(event).length };
  };

  return {
    name: 'cache',
    capabilities: { deletion: true, private: false, offline: true },
    backend,
    query: async (filters, queryOptions) => {
      try {
        const events = await query(filters.filter((f) => !f.search));
        queryOptions?.onUpdate?.(events);
        return ok(events);
      } catch (error) {
        return fail(error as Error);
      }
    },
    subscribe: (filters, onEvent) => {
      const listener = { filters, onEvent };
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    publish: async (event) => {
      try {
        const record = await recordFor(event);
        if (record === 'invalid') return fail('Invalid signature');
        if (!record) return ok({ store: 'cache' });
        await backend.put(record);
        if (event.kind === 3) follows.delete(event.pubkey);
        for (const { filters, onEvent } of listeners) {
          if (selectEvents([event], filters).length > 0) onEvent(event);
        }
        return ok({ store: 'cache' });
      } catch (error) {
        return fail(error as Error);
      }
    },
    remove: async (ids) => {
      const records = await backend.all();
      await backend.remove(records.filter((r) => ids.includes(r.event.id)).map((r) => r.key));
    },
  };
}

export interface PrecacheOptions {
  /** Relays to read; default the user's NIP-65 relays and the defaults */
  relays?: string[];
  /** Events per page, and at most this many pages (older pages follow `until`) */
  pageSize?: number;
  pages?: number;
}

/**
 * Loads the user's own events into `store` (newest first, page by page), so they read offline
 * and relay health (#454) can compare them; how many own events the relays returned
 */
export async function precacheOwnEvents(
  store: EventStore,
  pubkey: string,
  options: PrecacheOptions = {}
): Promise<number> {
  const relays = options.relays ?? (await fetchUserRelays(pubkey).catch(() => undefined));
  const pageSize = options.pageSize ?? 500;
  let until: number | undefined;
  let stored = 0;
  for (let page = 0; page < (options.pages ?? 5); page++) {
    const filter: FetchFilter = { authors: [pubkey], limit: pageSize };
    if (until !== undefined) filter.until = until;
    const events = (await fetchEvents(filter, relays, { waitForAll: true })).filter(
      (e) => e.pubkey === pubkey
    );
    for (const event of events) if ((await store.publish(event)).success) stored++;
    const oldest = events.at(-1)?.created_at;
    if (events.length < pageSize || oldest === undefined) break;
    until = oldest - 1;
  }
  return stored;
}
