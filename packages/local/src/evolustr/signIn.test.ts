import { setKnownPublicKey } from '@nostr-post/signer';
import { afterEach, describe, expect, it } from 'vitest';
import { type SignedIn, watchSignIn, whoIsSignedIn } from './signIn';

const g = globalThis as { nostr?: unknown; NostrBridge?: unknown };

/** A stand-in for the shard signer's widget */
const fakeBridge = (loggedIn: boolean, pubkey: string | null = null) => {
  let state = { loggedIn, pubkey };
  const listeners = new Set<(s: typeof state) => void>();
  g.NostrBridge = {
    getAuthState: () => state,
    onAuthChange: (listener: (s: typeof state) => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  return (next: typeof state) => {
    state = next;
    for (const listener of listeners) listener(next);
  };
};

afterEach(() => {
  setKnownPublicKey(undefined);
  delete g.nostr;
  delete g.NostrBridge;
});

describe('whoIsSignedIn', () => {
  it('is nobody without a signer', () => {
    expect(whoIsSignedIn()).toEqual({ signedIn: false });
  });

  it('takes an extension as signed in, its key unknown', () => {
    g.nostr = {};
    expect(whoIsSignedIn()).toEqual({ signedIn: true });
  });

  it("doesn't take the shard signer's window.nostr alone: it asks the widget", () => {
    g.nostr = {};
    fakeBridge(false);
    expect(whoIsSignedIn()).toEqual({ signedIn: false });
    fakeBridge(true, 'pk');
    expect(whoIsSignedIn()).toEqual({ signedIn: true, pubkey: 'pk' });
  });

  it('prefers the key the app reported', () => {
    fakeBridge(false);
    setKnownPublicKey('me');
    expect(whoIsSignedIn()).toEqual({ signedIn: true, pubkey: 'me' });
  });
});

describe('watchSignIn', () => {
  it('reports now, then each change once', () => {
    g.nostr = {};
    const change = fakeBridge(false);
    const seen: SignedIn[] = [];
    const stop = watchSignIn((who) => seen.push(who));
    change({ loggedIn: true, pubkey: 'a' });
    setKnownPublicKey('a'); // the app says the same: no change
    setKnownPublicKey(undefined);
    change({ loggedIn: true, pubkey: 'b' });
    change({ loggedIn: false, pubkey: null });
    stop();
    change({ loggedIn: true, pubkey: 'c' });
    expect(seen).toEqual([
      { signedIn: false },
      { signedIn: true, pubkey: 'a' },
      { signedIn: true, pubkey: 'b' },
      { signedIn: false },
    ]);
  });
});
