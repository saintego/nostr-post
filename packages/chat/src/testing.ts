/** Test helpers: a key as a chat signer, and relays in memory */

import type { FetchFilter, SignedEvent } from '@nostr-post/signer';
import { matchesFilter } from '@nostr-post/signer';
import * as nip44 from 'nostr-tools/nip44';
import { finalizeEvent, generateSecretKey, getPublicKey } from 'nostr-tools/pure';
import type { ChatSigner } from './types';

export interface TestAccount {
  key: Uint8Array;
  pubkey: string;
  signer: ChatSigner;
}

export function testAccount(): TestAccount {
  const key = generateSecretKey();
  const pubkey = getPublicKey(key);
  const secret = (other: string) => nip44.getConversationKey(key, other);
  return {
    key,
    pubkey,
    signer: {
      getPublicKey: async () => pubkey,
      signEvent: async (event) => finalizeEvent(event, key) as unknown as SignedEvent,
      nip44: {
        encrypt: async (other, text) => nip44.encrypt(text, secret(other)),
        decrypt: async (other, text) => nip44.decrypt(text, secret(other)),
      },
    },
  };
}

/** One relay in memory, with the functions of `relays.ts` */
export function memoryRelays() {
  const events: SignedEvent[] = [];
  const followers = new Set<{ filters: () => FetchFilter[]; onEvent: (e: SignedEvent) => void }>();
  const matches = (event: SignedEvent, filters: FetchFilter[]) =>
    filters.some((filter) => matchesFilter(event, filter));
  return {
    events,
    followRelays: (
      _relays: readonly string[],
      filters: () => FetchFilter[],
      onEvent: (event: SignedEvent) => void
    ) => {
      const follower = { filters, onEvent };
      followers.add(follower);
      for (const event of events) if (matches(event, filters())) onEvent(event);
      return () => {
        followers.delete(follower);
      };
    },
    sendTo: async (event: SignedEvent) => {
      events.push(event);
      for (const f of followers) if (matches(event, f.filters())) f.onEvent(event);
      return true;
    },
    inboxRelays: async (): Promise<string[]> => ['wss://inbox'],
  };
}
