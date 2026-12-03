/**
 * Uploading files to Blossom servers (BUD-02) without any UI: one signature covers all the files,
 * and a server that already has a file isn't sent it again. Photos in posts use
 * `@nostr-post/plugin-media`, which adds progress and retries.
 */

import { blossomUploadAuth, normalizeServer, nostrAuthorization } from '@nostr-post/core/blossom';
import type { NostrTag, Result, UnsignedNostrEvent } from '@nostr-post/core/types';
import type { SignedEvent } from './index';

export interface BlobFile {
  data: Uint8Array;
  /** Its media type, e.g. `text/html` */
  type: string;
}

/** Signs an event; the app's signer (NIP-07) or any other (NIP-46, a key) */
export type SignTemplate = (template: Omit<UnsignedNostrEvent, 'pubkey'>) => Promise<SignedEvent>;

export interface UploadedBlob {
  sha256: string;
  /** The servers that have it now */
  servers: string[];
}

const AUTH_SECONDS = 10 * 60;

export const sha256Hex = async (data: Uint8Array): Promise<string> => {
  const hash = await crypto.subtle.digest('SHA-256', data as Uint8Array<ArrayBuffer>);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
};

/** Whether the server has the file (BUD-01 `HEAD /<sha256>`) */
export const serverHasBlob = (server: string, sha256: string): Promise<boolean> =>
  fetch(`${normalizeServer(server)}/${sha256}`, {
    method: 'HEAD',
    signal: AbortSignal.timeout(10_000),
  }).then(
    (response) => response.ok,
    () => false
  );

const put = (file: BlobFile, sha256: string, server: string, auth: string): Promise<boolean> =>
  fetch(`${normalizeServer(server)}/upload`, {
    method: 'PUT',
    headers: { Authorization: auth, 'Content-Type': file.type, 'X-SHA-256': sha256 },
    body: new Blob([file.data as Uint8Array<ArrayBuffer>], { type: file.type }),
    signal: AbortSignal.timeout(60_000),
  }).then(
    (response) => response.ok,
    () => false
  );

/**
 * Puts the files on the servers. Asks for a signature only when a server misses a file; fails
 * when a file is on no server in the end. The result is in the files' order.
 */
export async function uploadBlobs(
  files: readonly BlobFile[],
  servers: readonly string[],
  sign: SignTemplate
): Promise<Result<UploadedBlob[]>> {
  const hashes = await Promise.all(files.map((file) => sha256Hex(file.data)));
  const has = await Promise.all(
    hashes.map((sha256) => Promise.all(servers.map((server) => serverHasBlob(server, sha256))))
  );
  const missing = hashes.filter((_, i) => has[i]?.includes(false));
  if (missing.length > 0) {
    const now = Math.floor(Date.now() / 1000);
    const template = blossomUploadAuth({
      sha256: missing[0] as string,
      expiration: now + AUTH_SECONDS,
      now,
      content: 'Upload a page',
    });
    const more = [...new Set(missing)].slice(1).map((sha256): NostrTag => ['x', sha256]);
    let auth: string;
    try {
      auth = nostrAuthorization(
        await sign({ ...template, tags: [...(template.tags as NostrTag[]), ...more] })
      );
    } catch (error) {
      return { success: false, error: error instanceof Error ? error : new Error(String(error)) };
    }
    await Promise.all(
      files.flatMap((file, i) =>
        servers.map(async (server, j) => {
          const on = has[i] as boolean[];
          if (!on[j]) on[j] = await put(file, hashes[i] as string, server, auth);
        })
      )
    );
  }
  const uploaded = hashes.map((sha256, i) => ({
    sha256,
    servers: servers.filter((_, j) => has[i]?.[j]),
  }));
  return uploaded.some((blob) => blob.servers.length === 0)
    ? { success: false, error: new Error('No media server accepted the files') }
    : { success: true, data: uploaded };
}
