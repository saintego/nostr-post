/**
 * Loading the user's own events ahead, so they read offline and relay health has them to compare.
 * It costs a download, so it's the app's choice (`startOfflineCache({ precache })`): which kinds,
 * and when (on wifi by default).
 *
 * Gap-free: a run records the span it loaded completely (`PrecacheCoverage`), not the newest event
 * cached (one posted today and cached on publish would hide everything before it). The next run
 * loads from now back to the end of that span, with an overlap for events signed earlier and sent
 * later (the outbox, another device offline). A run that stops early (page limit, relay failure)
 * doesn't move the span, so the next run tries the same stretch again.
 */

import {
  DEFAULT_RELAYS,
  type FetchFilter,
  fetchUserRelays,
  type SignedEvent,
} from '@nostr-post/signer';
import { queryRelays } from './relays/quorum';
import type { EventStore } from './store';

/** The span (seconds) whose own events were all loaded: `from` to `to` */
export interface PrecacheCoverage {
  /** Older than this wasn't loaded (0: the whole history) */
  from: number;
  to: number;
}

/** How far back each run reaches into what it already loaded: two days */
export const PRECACHE_OVERLAP_SECONDS = 2 * 86400;

export interface PrecacheOptions {
  /** Relays to read; default the user's NIP-65 relays and the defaults */
  relays?: string[];
  /** Only these kinds (e.g. a calendar app's); default all */
  kinds?: readonly number[];
  /** Events per page, and at most this many pages (older pages follow `until`); 200 and 3 */
  pageSize?: number;
  pages?: number;
  /** What earlier runs loaded; without it, the newest `pages × pageSize` events */
  coverage?: PrecacheCoverage;
  now?: number;
  /** Reads relays; default `queryRelays(…, { all: true })` (null: too few relays answered) */
  query?: (filters: FetchFilter[], relays: readonly string[]) => Promise<SignedEvent[] | null>;
}

export interface PrecacheResult {
  /** Own events the relays returned */
  loaded: number;
  /** The span now loaded completely, to keep for the next run */
  coverage?: PrecacheCoverage;
}

/** One page's filter: the user's events of `kinds`, between `since` and `until` */
const pageFilter = (
  pubkey: string,
  limit: number,
  kinds?: readonly number[],
  since?: number,
  until?: number
): FetchFilter => ({
  authors: [pubkey],
  limit,
  ...(kinds ? { kinds: [...kinds] } : {}),
  ...(since !== undefined ? { since } : {}),
  ...(until !== undefined ? { until } : {}),
});

/**
 * The coverage after a run that stopped early: a later run moves nothing (the next one tries
 * again); a first run covers what it reached
 */
const stoppedEarly = (
  known: PrecacheCoverage | undefined,
  loaded: number,
  oldest: number,
  startedAt: number
): PrecacheCoverage | undefined =>
  known ?? (loaded > 0 ? { from: oldest, to: startedAt } : undefined);

/**
 * Loads the user's own events into `store`, newest first, page by page, back to the end of
 * `coverage` (minus the overlap); returns what came and the coverage to keep
 */
export async function precacheOwnEvents(
  store: EventStore,
  pubkey: string,
  options: PrecacheOptions = {}
): Promise<PrecacheResult> {
  const relays = options.relays ?? (await fetchUserRelays(pubkey).catch(() => [...DEFAULT_RELAYS]));
  const pageSize = options.pageSize ?? 200;
  const query = options.query ?? ((filters, at) => queryRelays(filters, at, { all: true }));
  const startedAt = options.now ?? Math.floor(Date.now() / 1000);
  const known = options.coverage;
  const since = known ? Math.max(0, known.to - PRECACHE_OVERLAP_SECONDS) : undefined;
  let until: number | undefined;
  let loaded = 0;
  let oldest = startedAt;
  for (let page = 0; page < (options.pages ?? 3); page++) {
    // Relays only (not the cache), every relay answering: too few answers can't say "nothing older"
    const answer = await query([pageFilter(pubkey, pageSize, options.kinds, since, until)], relays);
    if (answer === null)
      return { loaded, coverage: stoppedEarly(known, loaded, oldest, startedAt) };
    const events = answer
      .filter((e) => e.pubkey === pubkey)
      .sort((a, b) => b.created_at - a.created_at);
    for (const event of events) await store.publish(event);
    loaded += events.length;
    oldest = events.at(-1)?.created_at ?? oldest;
    // A short page: nothing older left (back to `since`, or the whole history)
    if (events.length < pageSize) {
      return { loaded, coverage: { from: known?.from ?? 0, to: startedAt } };
    }
    until = oldest - 1;
  }
  return { loaded, coverage: stoppedEarly(known, loaded, oldest, startedAt) };
}
