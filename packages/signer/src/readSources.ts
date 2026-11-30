/**
 * Read sources: stores beside the relays that every read (`fetchEvents`) also asks, and that
 * keep what the relays return and what the user publishes. `@nostr-post/local` plugs its event
 * stores in here (an offline cache, later private stores), so feeds, views and domains read
 * through them without changing how they call `fetchEvents`.
 */

import type { FetchFilter, SignedEvent } from './index';

/** A store `fetchEvents` reads beside the relays */
export interface ReadSource {
  /** Shown where an event came from (e.g. `cache`) */
  name: string;
  /** Its events matching any of the filters, newest first */
  query: (filters: FetchFilter[]) => Promise<SignedEvent[]>;
  /**
   * Called with each event a relay returned (`from` is the relay) and each event the user
   * published (`from` is `publish`); the source decides what to keep
   */
  keep?: (event: SignedEvent, from: string) => void;
}

// Module state: the sources now registered, in the order they were added
let sources: ReadSource[] = [];

// Module state: which sources answered with each event, for views showing where it came from
const foundIn = new Map<string, string[]>();

/** Adds a read source; returns the function that removes it */
export function addReadSource(source: ReadSource): () => void {
  sources = [...sources, source];
  return () => {
    sources = sources.filter((s) => s !== source);
  };
}

/** The read sources now registered */
export const readSources = (): ReadSource[] => sources;

/** Hands an event to every source that keeps events; a failing source doesn't stop the others */
export function keepEvent(event: SignedEvent, from: string): void {
  for (const source of sources) {
    try {
      source.keep?.(event, from);
    } catch {
      // a source's failure must not break reading or publishing
    }
  }
}

const noteFoundIn = (id: string, name: string): void => {
  const names = foundIn.get(id) ?? [];
  if (!names.includes(name)) foundIn.set(id, [...names, name]);
};

/** The read sources that answered with the event in this session (e.g. `['cache']`); [] if none */
export const sourcesFoundIn = (id: string): string[] => foundIn.get(id) ?? [];

/**
 * Asks every source; resolves once all answered, with their events (a failing source counts as
 * none). `onEvents` gets each source's answer as it comes. Filters with NIP-50 `search` go to
 * relays only.
 */
export async function querySources(
  filters: FetchFilter[],
  onEvents?: (events: SignedEvent[]) => void
): Promise<SignedEvent[]> {
  const wanted = filters.filter((f) => !f.search);
  if (wanted.length === 0 || sources.length === 0) return [];
  const answers = await Promise.all(
    sources.map(async (source) => {
      try {
        const events = await source.query(wanted);
        for (const event of events) noteFoundIn(event.id, source.name);
        if (events.length > 0) onEvents?.(events);
        return events;
      } catch {
        return [];
      }
    })
  );
  return answers.flat();
}
