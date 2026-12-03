/** Relays of chats: live subscriptions that reconnect, and people's inbox relays (kind 10050) */

import {
  DEFAULT_RELAYS,
  type FetchFilter,
  fetchEvents,
  fetchUserRelays,
  publishToRelay,
  type SignedEvent,
  subscribeToRelay,
} from '@nostr-post/signer';
import { verifyEvent } from 'nostr-tools/pure';

export const INBOX_RELAYS_KIND = 10050;

const RETRY_MS = [1_000, 5_000, 15_000, 60_000];

/**
 * Calls `onEvent` with every valid event of the relays, each once, until the returned function
 * is called. A relay that drops the connection is asked again, less and less often.
 */
export function followRelays(
  relays: readonly string[],
  filters: () => FetchFilter[],
  onEvent: (event: SignedEvent, relay: string) => void
): () => void {
  const seen = new Set<string>();
  const stops = new Map<string, () => void>();
  let stopped = false;
  const follow = (relay: string, attempt: number): void => {
    if (stopped) return;
    const again = () => {
      const wait = RETRY_MS[Math.min(attempt, RETRY_MS.length - 1)] as number;
      const timer = setTimeout(() => follow(relay, attempt + 1), wait);
      stops.set(relay, () => clearTimeout(timer));
    };
    try {
      const unsubscribe = subscribeToRelay(relay, filters(), {
        onEvent: (raw) => {
          const event = raw as SignedEvent;
          if (typeof event?.id !== 'string' || seen.has(event.id)) return;
          if (!verifyEvent(event)) return;
          seen.add(event.id);
          onEvent(event, relay);
        },
        onEose: () => {},
        onClosed: again,
        onError: again,
      });
      stops.set(relay, unsubscribe);
    } catch {
      again(); // not a relay URL, or the browser refused the connection
    }
  };
  for (const relay of new Set(relays)) follow(relay, 0);
  return () => {
    stopped = true;
    for (const stop of stops.values()) stop();
  };
}

const relayTags = (event: SignedEvent | undefined): string[] =>
  (event?.tags ?? []).flatMap((t) => (t[0] === 'relay' && t[1] ? [t[1]] : []));

/** Where the person reads private messages; empty when they didn't say */
export async function inboxRelays(
  pubkey: string,
  relays: readonly string[] = DEFAULT_RELAYS
): Promise<string[]> {
  const from = await fetchUserRelays(pubkey, [...relays]);
  const events = await fetchEvents({ kinds: [INBOX_RELAYS_KIND], authors: [pubkey] }, from, {
    waitForAll: true,
  });
  return relayTags(events.sort((a, b) => b.created_at - a.created_at)[0]);
}

/**
 * Sends to every relay; whether at least one took it (known as soon as the first did). Unlike
 * posts, messages don't show up in the page's publishing progress, and a post being queued
 * meanwhile doesn't take them along.
 */
export const sendTo = (event: SignedEvent, relays: readonly string[]): Promise<boolean> =>
  Promise.any(
    [...new Set(relays)].map((relay) => publishToRelay(event, relay, { ignoreCapture: true }))
  ).catch(() => false);
