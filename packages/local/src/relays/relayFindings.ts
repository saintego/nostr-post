/**
 * What we found about public relays: which keep events and which drop or refuse them, as data in
 * one place for nostr-post and nostr-shard-signer (#469). Relay health (#454) adds what it sees
 * on the user's own relays at run time; this is what tests over days showed.
 *
 * From nostr-shard-signer's C13 checks (its issues #75, #153): markers, a counter and settings
 * events published to each relay and read back after 16 minutes, 1 day, 1 week.
 */

export type RelayVerdict = 'keeps' | 'drops' | 'refuses' | 'rate-limits';

export interface RelayFinding {
  relay: string;
  verdict: RelayVerdict;
  /** What was seen */
  note: string;
  /** Where it was seen */
  source: string;
}

export const RELAY_FINDINGS: readonly RelayFinding[] = [
  {
    relay: 'wss://nos.lol',
    verdict: 'keeps',
    note: 'kept small app events (markers, counter, settings)',
    source: 'nostr-shard-signer C13 (#75)',
  },
  {
    relay: 'wss://relay.primal.net',
    verdict: 'keeps',
    note: 'kept small app events (markers, counter, settings)',
    source: 'nostr-shard-signer C13 (#75)',
  },
  {
    relay: 'wss://nostr.mom',
    verdict: 'keeps',
    note: 'kept small app events (markers, counter, settings)',
    source: 'nostr-shard-signer C13 (#75)',
  },
  {
    relay: 'wss://offchain.pub',
    verdict: 'keeps',
    note: 'kept small app events (markers, counter, settings)',
    source: 'nostr-shard-signer C13 (#75)',
  },
  {
    relay: 'wss://relay.damus.io',
    verdict: 'rate-limits',
    note: 'kept events, but refused the third event of a quick burst: space writes out',
    source: 'nostr-shard-signer C13 (#75)',
  },
  {
    relay: 'wss://nostr.oxtr.dev',
    verdict: 'refuses',
    note: 'publishing failed',
    source: 'nostr-shard-signer C13 (#75)',
  },
  {
    relay: 'wss://relay.nostr.band',
    verdict: 'refuses',
    note: 'publishing failed',
    source: 'nostr-shard-signer C13 (#75)',
  },
  {
    relay: 'wss://nostr.bitcoiner.social',
    verdict: 'drops',
    note: 'dropped every event within a week',
    source: 'nostr-shard-signer (#153)',
  },
];

/** What is known about a relay, if anything */
export const relayFinding = (relay: string): RelayFinding | undefined =>
  RELAY_FINDINGS.find((f) => f.relay === relay.replace(/\/+$/, ''));
