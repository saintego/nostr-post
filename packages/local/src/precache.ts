/**
 * Loading the user's own events ahead, so they read offline and relay health has them to compare.
 * It costs a download, so it's the app's choice (`startOfflineCache({ precache })`): which kinds,
 * and when (on wifi by default). Incremental: only events newer than the newest one cached.
 */

import { type FetchFilter, fetchEvents, fetchUserRelays } from '@nostr-post/signer';
import type { EventStore } from './store';

export interface PrecacheOptions {
  /** Relays to read; default the user's NIP-65 relays and the defaults */
  relays?: string[];
  /** Only these kinds (e.g. a calendar app's); default all */
  kinds?: readonly number[];
  /** Events per page, and at most this many pages (older pages follow `until`); 200 and 3 */
  pageSize?: number;
  pages?: number;
}

/** The newest own event the store has (of `kinds`), as the `since` of the next load */
const newestCached = async (
  store: EventStore,
  pubkey: string,
  kinds?: readonly number[]
): Promise<number | undefined> => {
  const filter: FetchFilter = { authors: [pubkey], limit: 1 };
  if (kinds) filter.kinds = [...kinds];
  const found = await store.query([filter]);
  return found.success ? found.data[0]?.created_at : undefined;
};

/**
 * Loads the user's own events into `store`, newest first, page by page, only those newer than
 * the newest it has; how many the relays returned
 */
export async function precacheOwnEvents(
  store: EventStore,
  pubkey: string,
  options: PrecacheOptions = {}
): Promise<number> {
  const relays = options.relays ?? (await fetchUserRelays(pubkey).catch(() => undefined));
  const pageSize = options.pageSize ?? 200;
  const since = await newestCached(store, pubkey, options.kinds);
  let until: number | undefined;
  let loaded = 0;
  for (let page = 0; page < (options.pages ?? 3); page++) {
    const filter: FetchFilter = { authors: [pubkey], limit: pageSize };
    if (options.kinds) filter.kinds = [...options.kinds];
    if (since !== undefined) filter.since = since;
    if (until !== undefined) filter.until = until;
    const events = (await fetchEvents(filter, relays, { waitForAll: true })).filter(
      (e) => e.pubkey === pubkey
    );
    for (const event of events) await store.publish(event);
    loaded += events.length;
    const oldest = events.at(-1)?.created_at;
    if (events.length < pageSize || oldest === undefined) break;
    until = oldest - 1;
  }
  return loaded;
}
