/**
 * Turns the offline cache on in the browser: an IndexedDB cache that every read goes through
 * (`readThrough`), keeping what the keep plan names of what the user reads. Loading the user's
 * own events ahead costs a download, so it's off unless the app asks (`precache`), and then on
 * wifi only by default. The budget follows the browser's quota unless the user set one.
 */

import { knownPublicKey, onKnownPublicKeyChange } from '@nostr-post/signer';
import { applyBudget, budgetFromQuota, type Freed, type StorageBudget } from '../budget';
import { type CacheStore, cacheStore } from '../cacheStore';
import type { KeepPlan } from '../keepPlan';
import { type PrecacheOptions, precacheOwnEvents } from '../precache';
import { readThrough } from '../store';
import { mayDownload } from '../web/connection';
import { indexedDbCache } from './indexedDbCache';

/** When loading ahead may run: on wifi (or where the browser can't tell), always, or the app's check */
export type DownloadWhen = 'wifi' | 'always' | (() => boolean);

export interface OfflineCacheOptions {
  /** IndexedDB database name; default `nostr-post-cache` */
  name?: string;
  /** What to keep of what the user reads (`kinds`, `follows`, `conversations`, `seen`, …) */
  plan?: Omit<KeepPlan, 'pubkey'> | (() => Omit<KeepPlan, 'pubkey'>);
  /**
   * Load the user's own events ahead when they sign in: off by default. The plan's `kinds` apply
   * unless `kinds` is given; `when` defaults to `'wifi'`.
   */
  precache?: false | (PrecacheOptions & { when?: DownloadWhen });
  /** Bytes per category; default the user's saved budget, else from the browser's quota; `false`: none */
  budget?: StorageBudget | false;
}

export interface OfflineCache {
  store: CacheStore;
  /** The budget in use */
  budget: () => Promise<StorageBudget | undefined>;
  /** Saves the user's budget (this browser) and applies it */
  setBudget: (budget: StorageBudget) => Promise<Freed>;
  /** Loads the user's own events now (the user asked: on any connection); how many came */
  precache: (options?: PrecacheOptions) => Promise<number>;
  /** Stops reading through the cache (the data stays) */
  stop: () => void;
}

const budgetKey = (name: string) => `${name}:budget`;

/** The budget the user saved in this browser, if any */
export function savedBudget(name = 'nostr-post-cache'): StorageBudget | undefined {
  try {
    const saved = localStorage.getItem(budgetKey(name));
    return saved ? (JSON.parse(saved) as StorageBudget) : undefined;
  } catch {
    return undefined;
  }
}

const saveBudget = (name: string, budget: StorageBudget): void => {
  try {
    localStorage.setItem(budgetKey(name), JSON.stringify(budget));
  } catch {
    // private mode: the budget holds for this page only
  }
};

const quota = async (): Promise<number | undefined> => {
  try {
    return (await navigator.storage?.estimate?.())?.quota;
  } catch {
    return undefined;
  }
};

const allowed = (when: DownloadWhen = 'wifi'): boolean =>
  when === 'always' || (when === 'wifi' ? mayDownload() : when());

/** Starts the offline cache; reads go through it until `stop()` */
export function startOfflineCache(options: OfflineCacheOptions = {}): OfflineCache {
  const name = options.name ?? 'nostr-post-cache';
  const extra = () => (typeof options.plan === 'function' ? options.plan() : (options.plan ?? {}));
  const store = cacheStore(indexedDbCache(name), {
    plan: () => ({ ...extra(), pubkey: knownPublicKey() }),
  });
  const stopReading = readThrough(store);

  let chosen = options.budget === false ? undefined : (options.budget ?? savedBudget(name));
  const budget = async () =>
    options.budget === false ? undefined : (chosen ?? budgetFromQuota(await quota()));
  const fitBudget = async (): Promise<Freed> => {
    const now = await budget();
    return now ? applyBudget(store, now) : { count: 0, bytes: 0 };
  };
  void fitBudget().catch(() => {});

  const precacheNow = async (more: PrecacheOptions = {}): Promise<number> => {
    const pubkey = knownPublicKey();
    if (!pubkey) return 0;
    const settings = options.precache || {};
    const kinds = more.kinds ?? settings.kinds ?? extra().kinds;
    const loaded = await precacheOwnEvents(store, pubkey, { ...settings, ...more, kinds });
    await fitBudget();
    return loaded;
  };
  const onSignIn = (pubkey: string | undefined) => {
    if (!pubkey || !options.precache || !allowed(options.precache.when)) return;
    void precacheNow().catch(() => {});
  };
  onSignIn(knownPublicKey());
  const stopListening = onKnownPublicKeyChange(onSignIn);

  return {
    store,
    budget,
    setBudget: async (next) => {
      chosen = next;
      saveBudget(name, next);
      return fitBudget();
    },
    precache: precacheNow,
    stop: () => {
      stopReading();
      stopListening();
    },
  };
}
