/** The page's signer (NIP-07 `window.nostr`) as a chat signer */

import { getPublicKey, type SignedEvent, signEvent } from '@nostr-post/signer';
import type { ChatSigner } from '../types';

interface Nip44Provider {
  encrypt: (pubkey: string, plaintext: string) => Promise<string>;
  decrypt: (pubkey: string, ciphertext: string) => Promise<string>;
}

const nip44 = (): Nip44Provider => {
  const provider = (window.nostr as { nip44?: Nip44Provider } | undefined)?.nip44;
  if (!provider) throw new Error("Your signer can't encrypt messages (NIP-44)");
  return provider;
};

/** Whether the page's signer can read and write private messages */
export const canEncrypt = (): boolean =>
  typeof window !== 'undefined' && !!(window.nostr as { nip44?: unknown } | undefined)?.nip44;

export const browserChatSigner = (): ChatSigner => ({
  getPublicKey,
  signEvent: async (event) =>
    (await signEvent(
      { ...event, pubkey: await getPublicKey() } as Parameters<typeof signEvent>[0],
      { exact: true }
    )) as SignedEvent,
  nip44: {
    encrypt: async (pubkey, text) => nip44().encrypt(pubkey, text),
    decrypt: async (pubkey, text) => nip44().decrypt(pubkey, text),
  },
});
