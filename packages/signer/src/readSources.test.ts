import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearEventCache } from './eventCache';
import { fetchEvents } from './fetch';
import type { FetchFilter, SignedEvent } from './index';
import { addReadSource, keepEvent, querySources, sourcesFoundIn } from './readSources';

const note = (id: string, created_at: number): SignedEvent => ({
  id,
  pubkey: 'pk',
  sig: 'sig',
  kind: 1,
  created_at,
  content: id,
  tags: [],
});

const sourceOf = (name: string, events: SignedEvent[]) => ({
  name,
  query: async (filters: FetchFilter[]) =>
    events.filter((e) => filters.some((f) => !f.kinds || f.kinds.includes(e.kind))),
  keep: vi.fn(),
});

// A relay that can't be reached
class DeadRelay {
  onerror?: () => void;
  constructor() {
    setTimeout(() => this.onerror?.(), 0);
  }
  send() {}
  close() {}
}

let removers: Array<() => void> = [];
afterEach(() => {
  for (const remove of removers) remove();
  removers = [];
  clearEventCache();
  vi.unstubAllGlobals();
});

describe('read sources', () => {
  it('answer fetchEvents when no relay does (offline)', async () => {
    vi.stubGlobal('WebSocket', DeadRelay);
    removers.push(addReadSource(sourceOf('cache', [note('a', 1), note('b', 2)])));
    const updates: SignedEvent[][] = [];
    const events = await fetchEvents({ kinds: [1] }, ['wss://down.example'], {
      onUpdate: (e) => updates.push(e),
    });
    expect(events.map((e) => e.id)).toEqual(['b', 'a']);
    expect(updates.length).toBeGreaterThan(0);
    expect(sourcesFoundIn('a')).toEqual(['cache']);
  });

  it('answer particular events at once', async () => {
    removers.push(addReadSource(sourceOf('cache', [note('a', 1)])));
    vi.stubGlobal('WebSocket', DeadRelay);
    const events = await fetchEvents({ ids: ['a'] }, ['wss://down.example']);
    expect(events.map((e) => e.id)).toEqual(['a']);
  });

  it('skip search filters, and a failing source counts as none', async () => {
    removers.push(
      addReadSource({
        name: 'broken',
        query: () => Promise.reject(new Error('no')),
      }),
      addReadSource(sourceOf('cache', [note('a', 1)]))
    );
    expect(await querySources([{ kinds: [1], search: 'x' }])).toEqual([]);
    expect((await querySources([{ kinds: [1] }])).map((e) => e.id)).toEqual(['a']);
  });

  it('keep events handed to them, until removed', () => {
    const source = sourceOf('cache', []);
    const remove = addReadSource(source);
    keepEvent(note('a', 1), 'publish');
    expect(source.keep).toHaveBeenCalledWith(note('a', 1), 'publish');
    remove();
    keepEvent(note('b', 1), 'publish');
    expect(source.keep).toHaveBeenCalledTimes(1);
  });
});
