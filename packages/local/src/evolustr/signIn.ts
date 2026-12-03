/**
 * Who is signed in, as sync learns it (#517): it starts once someone is, pauses when they sign
 * out and connects again for the next user. A NIP-07 `window.nostr` alone isn't enough: the
 * nostr-shard-signer bridge defines it before anyone signs in, and asking it then waits for a
 * sign-in.
 */

import { knownPublicKey, onKnownPublicKeyChange } from '@nostr-post/signer';

export interface SignedIn {
  signedIn: boolean;
  /** Their public key, when known (an extension doesn't say until asked) */
  pubkey?: string;
}

interface BridgeAuth {
  loggedIn?: boolean;
  pubkey?: string | null;
}

/** The nostr-shard-signer widget's API (`nostr-bridge.js`), when the page loads it */
interface Bridge {
  getAuthState?: () => BridgeAuth;
  onAuthChange?: (listener: (state: BridgeAuth) => void) => () => void;
}

const bridge = (): Bridge | undefined => (globalThis as { NostrBridge?: Bridge }).NostrBridge;

/**
 * Who is signed in now: the public key the app reported (`setKnownPublicKey`), else the shard
 * signer's own state, else any NIP-07 signer (an extension: signed in, its key not asked yet)
 */
export function whoIsSignedIn(): SignedIn {
  const known = knownPublicKey();
  if (known) return { signedIn: true, pubkey: known };
  const auth = bridge()?.getAuthState?.();
  if (auth)
    return auth.loggedIn && auth.pubkey
      ? { signedIn: true, pubkey: auth.pubkey }
      : { signedIn: false };
  return { signedIn: !!(globalThis as { nostr?: unknown }).nostr };
}

const same = (a: SignedIn, b: SignedIn) => a.signedIn === b.signedIn && a.pubkey === b.pubkey;

/**
 * Calls `onChange` with who is signed in now, then each time that changes: told by the app
 * (`setKnownPublicKey`), the shard signer's widget (`onAuthChange`) or nostr-login (`nlAuth`)
 */
export function watchSignIn(onChange: (who: SignedIn) => void): () => void {
  let last: SignedIn | undefined;
  const check = () => {
    const who = whoIsSignedIn();
    if (last && same(last, who)) return;
    last = who;
    onChange(who);
  };
  const stopKnown = onKnownPublicKeyChange(check);
  const stopBridge = bridge()?.onAuthChange?.(() => check());
  globalThis.document?.addEventListener('nlAuth', check);
  check();
  return () => {
    stopKnown();
    stopBridge?.();
    globalThis.document?.removeEventListener('nlAuth', check);
  };
}
