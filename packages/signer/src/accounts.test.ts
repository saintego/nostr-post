import { afterEach, describe, expect, it, vi } from 'vitest';
import { type AccountSigner, createAccounts, pageBackend, parseAccounts } from './accounts';
import { setKnownPublicKey } from './knownPubkey';

const page = (pubkey: () => string): AccountSigner => ({
  getPublicKey: async () => pubkey(),
  signEvent: async (event) => ({ ...event, pubkey: pubkey(), id: 'id', sig: 'sig' }) as never,
  nip44: { encrypt: async (_p, text) => text, decrypt: async (_p, text) => text },
});

describe('accounts', () => {
  afterEach(() => setKnownPublicKey(undefined));

  it('keeps the list and the active one, and says when they change', () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => void values.set(key, value),
    };
    const accounts = createAccounts({ backends: [], storage });
    const changed = vi.fn();
    accounts.subscribe(changed);
    accounts.add({ pubkey: 'a', via: 'page' });
    accounts.add({ pubkey: 'b', via: 'bunker', connection: '{}' });
    accounts.add({ pubkey: 'a', via: 'page' });
    expect(changed).toHaveBeenCalledTimes(2);
    expect(accounts.active()?.pubkey).toBe('a');
    accounts.switchTo('b');
    accounts.switchTo('unknown');
    const again = createAccounts({ backends: [], storage });
    expect(again.list()).toHaveLength(2);
    expect(again.active()?.pubkey).toBe('b');
    again.remove('b');
    expect(again.active()?.pubkey).toBe('a');
  });

  it('never signs with another account than the one asked for', async () => {
    let signedIn = 'a';
    const accounts = createAccounts({ backends: [pageBackend(page(() => signedIn))] });
    accounts.add({ pubkey: 'a', via: 'page' });
    const event = { kind: 1, created_at: 0, tags: [], content: '' };
    setKnownPublicKey('a');
    expect(accounts.ready('a')).toBe(true);
    expect((await accounts.signer('a')?.signEvent(event))?.pubkey).toBe('a');
    signedIn = 'b';
    setKnownPublicKey('b');
    expect(accounts.ready('a')).toBe(false);
    await expect(accounts.signer('a')?.signEvent(event)).rejects.toThrow('Switch');
  });

  it('starts empty from a broken list', () => {
    expect(parseAccounts('{')).toEqual({ accounts: [] });
    expect(parseAccounts('{"accounts":[1,{"pubkey":"a","via":"page"}]}').accounts).toHaveLength(1);
  });
});
