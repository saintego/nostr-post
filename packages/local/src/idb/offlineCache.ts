/**
 * Turns the offline cache on in the browser: an IndexedDB cache that every read goes through
 * (`readThrough`), keeping the signed-in user's events, the authors they follow and open
 * conversations, and loading the user's own events once they sign in.
 */

import { knownPublicKey, onKnownPublicKeyChange } from '@nostr-post/signer';
import { applyBudget, DEFAULT_BUDGET, type StorageBudget } from '../budget';
import {
  type CacheStore,
  cacheStore,
  type PrecacheOptions,
  precacheOwnEvents,
} from '../cacheStore';
import type { KeepPlan } from '../keepPlan';
import { readThrough } from '../store';
import { indexedDbCache } from './indexedDbCache';

export interface OfflineCacheOptions {
  /** IndexedDB database name; default `nostr-post-cache` */
  name?: string;
  /**
   * What to keep beside the signed-in user's events and their follows: open conversations,
   * other authors, or every event read (`seen`)
   */
  plan?: Omit<KeepPlan, 'pubkey'> | (() => Omit<KeepPlan, 'pubkey'>);
  /** Load the user's own events when they sign in (default true); `false` or the options */
  precache?: boolean | PrecacheOptions;
  /**
   * Bytes per category, applied at start and after loading own events (least recently read
   * evicted first, own events never); default `DEFAULT_BUDGET`, `false` for none
   */
  budget?: StorageBudget | false;
}

export interface OfflineCache {
  store: CacheStore;
  /** Stops reading through the cache (the data stays) */
  stop: () => void;
}

/** Starts the offline cache; reads go through it until `stop()` */
export function startOfflineCache(options: OfflineCacheOptions = {}): OfflineCache {
  const extra = () => (typeof options.plan === 'function' ? options.plan() : (options.plan ?? {}));
  const store = cacheStore(indexedDbCache(options.name), {
    plan: () => ({ ...extra(), pubkey: knownPublicKey() }),
  });
  const stopReading = readThrough(store);
  const budget = options.budget ?? DEFAULT_BUDGET;
  const fitBudget = () => {
    if (budget) void applyBudget(store, budget).catch(() => {});
  };
  fitBudget();
  const precache = options.precache ?? true;
  const load = (pubkey: string | undefined) => {
    if (!pubkey || precache === false) return;
    void precacheOwnEvents(store, pubkey, precache === true ? {} : precache)
      .then(fitBudget)
      .catch(() => {});
  };
  load(knownPublicKey());
  const stopListening = onKnownPublicKeyChange(load);
  return {
    store,
    stop: () => {
      stopReading();
      stopListening();
    },
  };
}
