import { describe, expect, it } from 'vitest';
import { moveLegacyKeys, renamedKey } from './legacyStorage';

const memoryStorage = (entries: Record<string, string>): Storage => {
  const map = new Map(Object.entries(entries));
  return {
    get length() {
      return map.size;
    },
    key: (i) => [...map.keys()][i] ?? null,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
    clear: () => map.clear(),
  };
};

describe('keys from before the rename (#648)', () => {
  it('names the new key', () => {
    expect(renamedKey('nostr-post:accounts')).toBe('stufftr:accounts');
    expect(renamedKey('nostr-post-chat:offer-later:sync')).toBe('stufftr-chat:offer-later:sync');
    expect(renamedKey('other')).toBeUndefined();
  });

  it('moves them, keeping a value under the new name', () => {
    const storage = memoryStorage({
      'nostr-post:accounts': 'old',
      'nostr-post:device': 'old device',
      'stufftr:device': 'new device',
      other: 'x',
    });
    moveLegacyKeys(storage);
    expect(storage.getItem('stufftr:accounts')).toBe('old');
    expect(storage.getItem('stufftr:device')).toBe('new device');
    expect(storage.getItem('nostr-post:accounts')).toBeNull();
    expect(storage.getItem('nostr-post:device')).toBeNull();
    expect(storage.getItem('other')).toBe('x');
  });
});
