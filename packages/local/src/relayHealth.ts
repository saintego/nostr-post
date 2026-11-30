/**
 * Relay health (#454): which of the user's own events their relays dropped, and sending the
 * signed copies again (no key needed). The offline cache (#453) holds the own events to compare;
 * the quorum reads, republish rule and spaced publishing come from the relay helpers (#469).
 * The package reports and re-sends on request; it never picks or pays for a relay.
 */

import { getPublishRelays, type SignedEvent } from '@nostr-post/signer';
import type { CachedRecord, CacheStore } from './cacheStore';
import { isEphemeral } from './memoryStore';
import { publishSpaced, type SpacedOptions, type SpacedResult } from './relays/publishSpaced';
import { queryOne, queryRelays } from './relays/quorum';
import { type RelayFinding, relayFinding } from './relays/relayFindings';
import {
  addressFilter,
  checkItems,
  type NewerState,
  newestPerAddress,
  type RepublishItem,
  republishItems,
  tickedByDefault,
  writeRelaysOf,
} from './relays/republish';

/** What one relay holds of the user's events */
export interface RelayReport {
  relay: string;
  /** It answered every read; false: refused, failed or timed out (nothing is known) */
  answered: boolean;
  /** How many events were checked */
  checked: number;
  /** Own events it doesn't have (nor a newer version of) */
  missing: SignedEvent[];
  /** What tests showed about it, if known */
  finding?: RelayFinding;
}

export interface HealthReport {
  /** Seconds */
  checkedAt: number;
  relays: RelayReport[];
}

/** How often relay health runs at most by default (seconds): once a day */
export const HEALTH_INTERVAL_SECONDS = 86400;

/** Whether a check is due, at most once per `everySeconds` (respects relays' limits) */
export const healthCheckDue = (
  lastCheckedAt: number | undefined,
  now: number,
  everySeconds = HEALTH_INTERVAL_SECONDS
): boolean => lastCheckedAt === undefined || now - lastCheckedAt >= everySeconds;

/** NIP-70 protected events: only their author may publish them, after AUTH; not re-sent */
const isProtected = (event: SignedEvent): boolean => event.tags.some((t) => t[0] === '-');

export interface OwnEventsOptions {
  /** Skip events newer than this (seconds): they may still be on their way; default 10 min */
  minAgeSeconds?: number;
  /** At most this many, newest first; default 200 */
  max?: number;
  now?: number;
}

/**
 * The own events worth checking, from the offline cache's records: the user's, newest version
 * per address, not ephemeral, deletions or protected, settled for a while; newest first
 */
export function ownEventsToCheck(
  records: readonly CachedRecord[],
  pubkey: string,
  options: OwnEventsOptions = {}
): SignedEvent[] {
  const now = options.now ?? Math.floor(Date.now() / 1000);
  const settled = now - (options.minAgeSeconds ?? 600);
  const own = records
    .map((r) => r.event)
    .filter(
      (e) =>
        e.pubkey === pubkey &&
        e.created_at <= settled &&
        e.kind !== 5 &&
        !isEphemeral(e.kind) &&
        !isProtected(e)
    );
  return newestPerAddress(own)
    .sort((a, b) => b.created_at - a.created_at)
    .slice(0, options.max ?? 200);
}

const chunks = <T>(items: readonly T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) =>
    items.slice(i * size, i * size + size)
  );

export interface CheckOptions {
  /** One relay's events for filters; rejects when it can't answer. Default `queryOne` */
  answerOf?: (relay: string, filters: Parameters<typeof queryOne>[1]) => Promise<SignedEvent[]>;
  /** Ids per read; default 100 */
  batch?: number;
  now?: number;
}

/** What `relay` holds of `events`: by id, then by address for the ones not found */
const checkRelay = async (
  relay: string,
  events: readonly SignedEvent[],
  options: CheckOptions
): Promise<RelayReport> => {
  const answerOf = options.answerOf ?? queryOne;
  const report = (answered: boolean, missing: SignedEvent[]): RelayReport => {
    const finding = relayFinding(relay);
    return { relay, answered, checked: events.length, missing, ...(finding ? { finding } : {}) };
  };
  try {
    const found = new Set<string>();
    // One read at a time per relay, so a check never floods it
    for (const ids of chunks(
      events.map((e) => e.id),
      options.batch ?? 100
    )) {
      for (const e of await answerOf(relay, [{ ids }])) found.add(e.id);
    }
    const notFound = events.filter((e) => !found.has(e.id));
    const versioned = notFound.filter((e) => !addressFilter(e).ids);
    const newer = versioned.length
      ? await answerOf(relay, versioned.map(addressFilter))
      : ([] as SignedEvent[]);
    const superseded = (e: SignedEvent) =>
      newer.some((n) => n.kind === e.kind && n.pubkey === e.pubkey && n.created_at >= e.created_at);
    return report(
      true,
      notFound.filter((e) => !superseded(e))
    );
  } catch {
    return report(false, []);
  }
};

/** Checks each relay for `events` (relays in parallel, reads per relay one at a time) */
export async function checkRelayHealth(
  events: readonly SignedEvent[],
  relays: readonly string[],
  options: CheckOptions = {}
): Promise<HealthReport> {
  const reports = await Promise.all(relays.map((relay) => checkRelay(relay, events, options)));
  return { checkedAt: options.now ?? Math.floor(Date.now() / 1000), relays: reports };
}

/** The user's write relays: from their cached relay list (NIP-65), else `getPublishRelays` */
export async function ownWriteRelays(
  records: readonly CachedRecord[],
  pubkey: string
): Promise<string[]> {
  const fromList = writeRelaysOf(records.map((r) => r.event)).get(pubkey);
  if (fromList?.length) return fromList;
  return getPublishRelays(pubkey).catch(() => []);
}

/**
 * Checks the user's own events in the offline cache against their write relays (or `relays`):
 * what to run on app open, when `healthCheckDue`
 */
export async function runRelayHealth(
  store: CacheStore,
  pubkey: string,
  options: CheckOptions & OwnEventsOptions & { relays?: string[] } = {}
): Promise<HealthReport> {
  const records = await store.backend.all();
  const events = ownEventsToCheck(records, pubkey, options);
  const relays = options.relays ?? (await ownWriteRelays(records, pubkey));
  return checkRelayHealth(events, relays, options);
}

/** A planned re-upload: each item with whether a newer version exists and whether it's ticked */
export interface ReuploadPlan {
  items: RepublishItem[];
  states: NewerState[];
  ticked: boolean[];
}

/**
 * What to send again: the events relays dropped, to `relays` (the user's choice, e.g. another
 * relay) or else back to the relays that dropped them. Every relay is read first (republish
 * rule): anything with a newer version anywhere is left out, and profiles, follow lists and
 * relay lists are not ticked unless the user ticks them.
 */
export async function planReupload(
  report: HealthReport,
  options: {
    relays?: string[];
    /** Reads an address from relays, every relay answering; default `queryRelays(…, { all })` */
    query?: (
      filter: ReturnType<typeof addressFilter>,
      relays: readonly string[]
    ) => Promise<SignedEvent[] | null>;
  } = {}
): Promise<ReuploadPlan> {
  const droppedBy = new Map<string, string[]>();
  const events = new Map<string, SignedEvent>();
  for (const r of report.relays) {
    for (const e of r.missing) {
      events.set(e.id, e);
      droppedBy.set(e.id, [...(droppedBy.get(e.id) ?? []), r.relay]);
    }
  }
  const items = republishItems([...events.values()], options.relays ?? []).map((item) =>
    options.relays ? item : { ...item, relays: droppedBy.get(item.event.id) ?? [] }
  );
  // Read every relay the report checked too: a newer version anywhere means don't send
  const everywhere = report.relays.map((r) => r.relay);
  const query =
    options.query ??
    ((filter, relays) =>
      queryRelays([filter], [...new Set([...relays, ...everywhere])], { all: true }));
  const states = await checkItems(items, query);
  return {
    items,
    states,
    ticked: items.map((item, i) => tickedByDefault(item.kind, states[i] ?? 'unknown')),
  };
}

/** Sends the ticked items to their relays, spaced out; one result per event and relay */
export async function reupload(
  plan: ReuploadPlan,
  options: SpacedOptions = {}
): Promise<SpacedResult[]> {
  const byRelays = new Map<string, SignedEvent[]>();
  plan.items.forEach((item, i) => {
    if (!plan.ticked[i] || item.relays.length === 0) return;
    const key = item.relays.join(' ');
    byRelays.set(key, [...(byRelays.get(key) ?? []), item.event]);
  });
  const results = await Promise.all(
    [...byRelays].map(([relays, events]) => publishSpaced(events, relays.split(' '), options))
  );
  return results.flat();
}
