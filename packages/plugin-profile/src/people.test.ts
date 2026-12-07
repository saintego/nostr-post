import { describe, expect, it } from 'vitest';
import { followsOf, matchRank, mergePeople, rankPeople } from './people';

const key = (c: string) => c.repeat(64);

describe('followsOf', () => {
  it('lists the p tags once, in order, skipping what is not a key', () => {
    const list = {
      tags: [
        ['p', key('b')],
        ['t', 'nostr'],
        ['p', 'npub1nope'],
        ['p', key('a'), 'wss://relay'],
        ['p', key('b')],
      ],
    };
    expect(followsOf(list)).toEqual([key('b'), key('a')]);
    expect(followsOf(undefined)).toEqual([]);
  });
});

describe('matchRank', () => {
  it('ranks the name start, then a word start, then anywhere or the NIP-05 address', () => {
    expect(matchRank('ali', key('a'), { name: 'Alice' })).toBe(0);
    expect(matchRank('smi', key('a'), { display_name: 'Anna Smith' })).toBe(1);
    expect(matchRank('nn', key('a'), { display_name: 'Anna' })).toBe(2);
    expect(matchRank('example', key('a'), { name: 'x', nip05: 'x@example.com' })).toBe(2);
    expect(matchRank('bob', key('a'), { name: 'Alice' })).toBeUndefined();
  });

  it('matches everyone when nothing is typed, and the key start without a profile', () => {
    expect(matchRank('  ', key('a'))).toBe(0);
    expect(matchRank('aaaa', key('a'))).toBe(0);
  });
});

describe('rankPeople', () => {
  it('keeps matches only, best first, equal ones in their order', () => {
    const profiles = new Map([
      [key('a'), { name: 'Martin' }],
      [key('b'), { name: 'Tina' }],
      [key('c'), { name: 'Tom' }],
      [key('d'), { name: 'Bob' }],
    ]);
    const ranked = rankPeople('t', [key('a'), key('b'), key('c'), key('d')], profiles);
    expect(ranked.map((p) => p.profile.name)).toEqual(['Tina', 'Tom', 'Martin']);
  });
});

describe('mergePeople', () => {
  it('keeps each person where they first appear', () => {
    const a = { pubkey: key('a'), profile: { name: 'A' } };
    const b = { pubkey: key('b'), profile: {} };
    expect(mergePeople([a], [b, { ...a, profile: {} }])).toEqual([a, b]);
  });
});
