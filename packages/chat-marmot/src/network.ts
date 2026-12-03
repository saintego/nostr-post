/** marmot-ts' view of the relays, on nostr-post's shared connections */

import type { NostrNetworkInterface } from '@internet-privacy/marmot-ts';
import { followRelays, type Inbox } from '@nostr-post/chat';
import {
  type FetchFilter,
  fetchEvents,
  publishToRelay,
  type SignedEvent,
} from '@nostr-post/signer';

type Filters = Parameters<NostrNetworkInterface['request']>[1];
type MarmotEvent = Awaited<ReturnType<NostrNetworkInterface['request']>>[number];

const list = (filters: Filters): FetchFilter[] =>
  (Array.isArray(filters) ? filters : [filters]) as FetchFilter[];

const asMarmot = (event: SignedEvent): MarmotEvent => event as unknown as MarmotEvent;

export const marmotNetwork = (
  inbox: Pick<Inbox, 'relaysOf'>,
  fallback: readonly string[]
): NostrNetworkInterface => ({
  publish: async (relays, event) => {
    // Relay by relay: these don't show up in the page's publishing progress
    const answers = relays.map(async (relay) => {
      const sent = publishToRelay(event as unknown as SignedEvent, relay, { ignoreCapture: true });
      const error = await sent.then(
        () => undefined,
        (e: Error) => e.message
      );
      return [relay, { from: relay, ok: !error, ...(error ? { message: error } : {}) }] as const;
    });
    return Object.fromEntries(await Promise.all(answers));
  },
  request: async (relays, filters) =>
    (await fetchEvents(list(filters), relays, { waitForAll: true })).map(asMarmot),
  subscription: (relays, filters) => ({
    subscribe: (observer) => ({
      unsubscribe: followRelays(
        relays,
        () => list(filters),
        (event) => observer.next?.(asMarmot(event))
      ),
    }),
  }),
  getUserInboxRelays: async (pubkey) => {
    const relays = await inbox.relaysOf(pubkey);
    return [...(relays.length > 0 ? relays : fallback)];
  },
});
