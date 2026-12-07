import { beforeEach, describe, expect, it, vi } from 'vitest';

const fetchEvents = vi.fn();
const profiles = new Map<string, { name: string }>();
vi.mock('@nostr-post/signer', async (original) => ({
  ...(await original<typeof import('@nostr-post/signer')>()),
  fetchEvents: (...args: unknown[]) => fetchEvents(...args),
  fetchProfiles: async (pubkeys: string[]) =>
    new Map(pubkeys.flatMap((p) => (profiles.has(p) ? [[p, profiles.get(p)]] : []))),
  getCachedProfile: (pubkey: string) => profiles.get(pubkey),
}));

import { clearFollows, findPeople, nearPeople } from './people';

const key = (c: string) => c.repeat(64);
const followList = (...pubkeys: string[]) => ({
  id: 'x',
  pubkey: key('0'),
  kind: 3,
  created_at: 1,
  tags: pubkeys.map((p) => ['p', p]),
  content: '',
  sig: '',
});

beforeEach(() => {
  clearFollows();
  fetchEvents.mockReset();
  profiles.clear();
  profiles.set(key('a'), { name: 'Anna' });
  profiles.set(key('b'), { name: 'Andrew' });
  profiles.set(key('c'), { name: 'Carl' });
});

describe('nearPeople', () => {
  it('lists those the app knows, then follows, without the user', async () => {
    fetchEvents.mockResolvedValue([followList(key('b'), key('0'), key('c'), key('a'))]);
    const found = await nearPeople('', { self: key('0'), known: [key('a')] });
    expect(found.map((p) => p.profile.name)).toEqual(['Anna', 'Andrew', 'Carl']);
  });

  it('keeps the matches only, those known first', async () => {
    fetchEvents.mockResolvedValue([followList(key('b'), key('c'))]);
    const found = await nearPeople('an', { self: key('0'), known: [key('a')] });
    expect(found.map((p) => p.profile.name)).toEqual(['Anna', 'Andrew']);
    expect(found.map((p) => p.relation)).toEqual(['known', 'follows']);
  });

  it("doesn't wait for a follow list that takes long", async () => {
    fetchEvents.mockReturnValue(new Promise(() => {}));
    const found = await nearPeople('', { self: key('0'), known: [key('a')], waitMs: 20 });
    expect(found.map((p) => p.profile.name)).toEqual(['Anna']);
  });

  it('reads a follow list once', async () => {
    fetchEvents.mockResolvedValue([followList(key('c'))]);
    await nearPeople('', { self: key('0') });
    await nearPeople('c', { self: key('0') });
    expect(fetchEvents).toHaveBeenCalledTimes(1);
  });
});

describe('findPeople', () => {
  it('adds those found by name after the known ones, each once', async () => {
    fetchEvents.mockImplementation(async (filter: { kinds: number[] }) =>
      filter.kinds[0] === 3
        ? [followList(key('b'))]
        : [
            { ...followList(), kind: 0, pubkey: key('b'), content: '{"name":"Andrew"}' },
            { ...followList(), kind: 0, pubkey: key('d'), content: '{"name":"Andy"}' },
          ]
    );
    const found = await findPeople('and', { self: key('0') });
    expect(found.map((p) => p.profile.name)).toEqual(['Andrew', 'Andy']);
  });
});
