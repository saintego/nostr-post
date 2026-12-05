/** marmot-ts' view of the relays, on nostr-post's shared connections */

import type { NostrNetworkInterface } from '@internet-privacy/marmot-ts';
import { followRelays, type Inbox, sendTo } from '@nostr-post/chat';
import { type FetchFilter, fetchEvents, type SignedEvent } from '@nostr-post/signer';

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
    const answers = relays.map(async (relay) => {
      const ok = await sendTo(event as unknown as SignedEvent, [relay]);
      return [relay, { from: relay, ok }] as const;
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
