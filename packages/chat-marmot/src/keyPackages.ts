/** Key packages (kind 30443): how people say they can be added to Marmot chats, one per device */

import { fetchEvents, fetchUserRelays, type SignedEvent } from '@nostr-post/signer';

export const KEY_PACKAGE_KIND = 30443;

/**
 * Each person's newest key package: the device they set up last. marmot-ts takes one device of a
 * person into a group (#536).
 */
export function newestKeyPackages(events: readonly SignedEvent[]): Map<string, SignedEvent> {
  const people = new Map<string, SignedEvent>();
  for (const event of events) {
    if ((people.get(event.pubkey)?.created_at ?? -1) < event.created_at) {
      people.set(event.pubkey, event);
    }
  }
  return people;
}

export async function fetchKeyPackages(
  pubkeys: readonly string[],
  relays: readonly string[]
): Promise<Map<string, SignedEvent>> {
  if (pubkeys.length === 0) return new Map();
  const from = await fetchUserRelays([...pubkeys], [...relays]);
  const filter = { kinds: [KEY_PACKAGE_KIND], authors: [...pubkeys] };
  return newestKeyPackages(await fetchEvents(filter, from, { waitForAll: true }));
}
