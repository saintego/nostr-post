import type { SignedEvent } from '@nostr-post/signer';

/** Whether an event has the `-` tag (NIP-70): relays take it only from its author, if at all */
export const isProtected = (event: Pick<SignedEvent, 'tags'>): boolean =>
  event.tags.some((t) => t[0] === '-');
