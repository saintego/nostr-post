/**
 * Files for private messages: encrypted on the device, so servers keep only bytes they can't
 * read. The key, nonce and hashes go into the encrypted message (NIP-17 kind 15), never to the
 * server.
 */

import { sha256Hex } from './hash';

/** What a message needs to say so the recipient can open the file */
export interface FileSecret {
  algorithm: 'aes-gcm';
  /** Hex */
  key: string;
  /** Hex */
  nonce: string;
  /** SHA-256 of the encrypted file: what the server has */
  x: string;
  /** SHA-256 of the file itself */
  ox: string;
}

const toHex = (bytes: Uint8Array): string =>
  [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');

const fromHex = (hex: string): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(hex.match(/../g) ?? [], (pair) => Number.parseInt(pair, 16));

const importKey = (key: Uint8Array<ArrayBuffer>, use: 'encrypt' | 'decrypt') =>
  crypto.subtle.importKey('raw', key, 'AES-GCM', false, [use]);

/** The file encrypted with a key of its own */
export async function encryptFile(
  data: Uint8Array
): Promise<{ encrypted: Uint8Array; secret: FileSecret }> {
  const key = crypto.getRandomValues(new Uint8Array(32));
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: nonce },
      await importKey(key, 'encrypt'),
      data as Uint8Array<ArrayBuffer>
    )
  );
  const [x, ox] = await Promise.all([sha256Hex(encrypted), sha256Hex(data)]);
  return {
    encrypted,
    secret: { algorithm: 'aes-gcm', key: toHex(key), nonce: toHex(nonce), x, ox },
  };
}

/** The file again; throws when it was changed or the key is wrong */
export async function decryptFile(encrypted: Uint8Array, secret: FileSecret): Promise<Uint8Array> {
  if (secret.x && (await sha256Hex(encrypted)) !== secret.x)
    throw new Error('The file was changed');
  return new Uint8Array(
    await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: fromHex(secret.nonce) },
      await importKey(fromHex(secret.key), 'decrypt'),
      encrypted as Uint8Array<ArrayBuffer>
    )
  );
}

/** The secret as tags of a NIP-17 file message */
export const fileSecretTags = (secret: FileSecret): string[][] => [
  ['encryption-algorithm', secret.algorithm],
  ['decryption-key', secret.key],
  ['decryption-nonce', secret.nonce],
  ['x', secret.x],
  ['ox', secret.ox],
];

/** The secret from a file message's tags; undefined when it isn't one we can open */
export function fileSecretOf(tags: readonly string[][]): FileSecret | undefined {
  const tag = (name: string) => tags.find((t) => t[0] === name)?.[1] ?? '';
  const isHex = (text: string) => /^([0-9a-f]{2})+$/i.test(text);
  const [key, nonce] = [tag('decryption-key'), tag('decryption-nonce')];
  if (tag('encryption-algorithm') !== 'aes-gcm' || !isHex(key) || !isHex(nonce)) return undefined;
  return { algorithm: 'aes-gcm', key, nonce, x: tag('x'), ox: tag('ox') };
}
