/** Key packages (kind 30443): how people say they can be added to Marmot chats, one per device */

import { fetchEvents, fetchUserRelays, type SignedEvent } from '@nostr-post/signer';

export const KEY_PACKAGE_KIND = 30443;

/** The newest key package of each device (`d` tag), by person */
export function newestKeyPackages(events: readonly SignedEvent[]): Map<string, SignedEvent[]> {
  const devices = new Map<string, SignedEvent>();
  for (const event of events) {
    const slot = `${event.pubkey}:${event.tags.find((t) => t[0] === 'd')?.[1] ?? ''}`;
    if ((devices.get(slot)?.created_at ?? -1) < event.created_at) devices.set(slot, event);
  }
  const people = new Map<string, SignedEvent[]>();
  for (const event of devices.values()) {
    people.set(event.pubkey, [...(people.get(event.pubkey) ?? []), event]);
  }
  return people;
}

export async function fetchKeyPackages(
  pubkeys: readonly string[],
  relays: readonly string[]
): Promise<Map<string, SignedEvent[]>> {
  if (pubkeys.length === 0) return new Map();
  const from = await fetchUserRelays([...pubkeys], [...relays]);
  const filter = { kinds: [KEY_PACKAGE_KIND], authors: [...pubkeys] };
  return newestKeyPackages(await fetchEvents(filter, from, { waitForAll: true }));
}
