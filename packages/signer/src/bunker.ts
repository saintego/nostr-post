/**
 * @nostr-post/signer/bunker - NIP-46 bunkers (Amber, nsec.app, …) as accounts: each has a
 * connection of its own, so it signs and reads messages also while another account is active
 */

import { BunkerSigner, parseBunkerInput } from 'nostr-tools/nip46';
import { generateSecretKey } from 'nostr-tools/pure';
import type { Account, AccountBackend, AccountSigner } from './accounts';
import type { SignedEvent } from './index';

interface Connection {
  /** This app's key for talking to the bunker (hex); not the user's */
  client: string;
  pubkey: string;
  relays: string[];
  secret: string | null;
}

const toHex = (bytes: Uint8Array): string =>
  [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex: string): Uint8Array =>
  Uint8Array.from(hex.match(/../g) ?? [], (byte) => Number.parseInt(byte, 16));

const bunkerOf = (connection: Connection, onAuth?: (url: string) => void): BunkerSigner => {
  const { client, ...pointer } = connection;
  return BunkerSigner.fromBunker(fromHex(client), pointer, onAuth ? { onauth: onAuth } : {});
};

/** Connects a bunker (`bunker://…` or its NIP-05 name); the account to add (`Accounts.add`) */
export async function connectBunker(
  input: string,
  onAuth?: (url: string) => void
): Promise<Account> {
  const pointer = await parseBunkerInput(input.trim());
  if (!pointer) throw new Error('This is not a bunker address');
  const connection: Connection = { ...pointer, client: toHex(generateSecretKey()) };
  const bunker = bunkerOf(connection, onAuth);
  try {
    await bunker.connect();
    const pubkey = await bunker.getPublicKey();
    return { pubkey, via: 'bunker', connection: JSON.stringify(connection) };
  } finally {
    await bunker.close();
  }
}

/** `onAuth` opens the page where the bunker asks the user to approve */
export function bunkerBackend(onAuth?: (url: string) => void): AccountBackend {
  const open = new Map<string, BunkerSigner>();
  const bunker = ({ pubkey, connection }: Account): BunkerSigner => {
    const known = open.get(pubkey);
    if (known) return known;
    const started = bunkerOf(JSON.parse(connection ?? '{}') as Connection, onAuth);
    open.set(pubkey, started);
    return started;
  };
  return {
    id: 'bunker',
    ready: (account) => !!account.connection,
    signer: (account): AccountSigner => ({
      getPublicKey: async () => account.pubkey,
      signEvent: async (event) =>
        (await bunker(account).signEvent(event)) as unknown as SignedEvent,
      nip44: {
        encrypt: (pubkey, text) => bunker(account).nip44Encrypt(pubkey, text),
        decrypt: (pubkey, text) => bunker(account).nip44Decrypt(pubkey, text),
      },
    }),
  };
}
