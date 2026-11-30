import { type FetchFilter, matchesFilter, type SignedEvent } from '@nostr-post/signer';
import { describe, expect, it } from 'vitest';
import type { CachedRecord } from './cacheStore';
import {
  checkRelayHealth,
  healthCheckDue,
  ownEventsToCheck,
  ownWriteRelays,
  planReupload,
  reupload,
} from './relayHealth';

const ev = (
  id: string,
  kind: number,
  created_at: number,
  tags: SignedEvent['tags'] = [],
  pubkey = 'me'
): SignedEvent => ({ id, pubkey, sig: 'sig', kind, created_at, content: '', tags });

const record = (event: SignedEvent): CachedRecord => ({
  key: event.id,
  event,
  category: 'own',
  storedAt: 0,
  usedAt: 0,
  size: 1,
});

const note = ev('note', 1, 100);
const profile = ev('profile', 0, 100);
const page = ev('page', 30023, 100, [['d', 'about']]);

/** Relays as data: what each one holds; `down` can't answer */
const relaysHolding =
  (held: Record<string, SignedEvent[]>) =>
  async (relay: string, filters: FetchFilter[]): Promise<SignedEvent[]> => {
    if (relay === 'down') throw new Error('closed');
    return (held[relay] ?? []).filter((e) => filters.some((f) => matchesFilter(e, f)));
  };

describe('ownEventsToCheck', () => {
  it('takes settled own events, newest version, no deletions, protected or ephemeral', () => {
    const records = [
      note,
      profile,
      ev('profile-old', 0, 50),
      ev('fresh', 1, 990),
      ev('deletion', 5, 100),
      ev('protected', 1, 100, [['-']]),
      ev('ephemeral', 20001, 100),
      ev('other', 1, 100, [], 'someone'),
    ].map(record);
    const ids = ownEventsToCheck(records, 'me', { now: 1000 }).map((e) => e.id);
    expect(ids.sort()).toEqual(['note', 'profile']);
  });
});

describe('checkRelayHealth', () => {
  it('reports what each relay dropped; a newer version there is not missing', async () => {
    const newerPage = ev('page2', 30023, 200, [['d', 'about']]);
    const answerOf = relaysHolding({
      good: [note, profile, page],
      lossy: [profile, newerPage],
    });
    const report = await checkRelayHealth([note, profile, page], ['good', 'lossy', 'down'], {
      answerOf,
      batch: 2,
      now: 5,
    });
    expect(report.checkedAt).toBe(5);
    expect(report.relays.map((r) => [r.relay, r.answered, r.missing.map((e) => e.id)])).toEqual([
      ['good', true, []],
      ['lossy', true, ['note']],
      ['down', false, []],
    ]);
  });

  it('is due once a day by default', () => {
    expect(healthCheckDue(undefined, 10)).toBe(true);
    expect(healthCheckDue(0, 3600)).toBe(false);
    expect(healthCheckDue(0, 86400)).toBe(true);
  });

  it("uses the user's cached relay list", async () => {
    const list = ev('list', 10002, 1, [['r', 'wss://mine.example']]);
    expect(await ownWriteRelays([record(list)], 'me')).toEqual(['wss://mine.example']);
  });
});

describe('re-upload', () => {
  const report = {
    checkedAt: 0,
    relays: [
      { relay: 'lossy', answered: true, checked: 3, missing: [note, profile] },
      { relay: 'good', answered: true, checked: 3, missing: [] },
    ],
  };

  it('sends dropped events back where they went missing, never over a newer version', async () => {
    const newerProfile = ev('profile2', 0, 300);
    const plan = await planReupload(report, {
      query: async (filter) => (filter.kinds?.[0] === 0 ? [profile, newerProfile] : [note]),
    });
    expect(plan.items.map((i) => [i.event.id, i.relays])).toEqual([
      ['note', ['lossy']],
      ['profile', ['lossy']],
    ]);
    expect(plan.states).toEqual(['none', 'newer']);
    expect(plan.ticked).toEqual([true, false]);
    const sent: string[] = [];
    const results = await reupload(plan, {
      publishOne: async (relay, event) => {
        sent.push(`${event.id}@${relay}`);
      },
      sleep: async () => {},
    });
    expect(sent).toEqual(['note@lossy']);
    expect(results.map((r) => r.status)).toEqual(['ok']);
  });

  it('sends to the relays the user chose instead', async () => {
    const plan = await planReupload(report, {
      relays: ['wss://other.example'],
      query: async () => [],
    });
    expect(plan.items.every((i) => i.relays.join() === 'wss://other.example')).toBe(true);
    // A profile is never ticked by default: the user ticks it
    expect(plan.ticked).toEqual([true, false]);
  });
});
