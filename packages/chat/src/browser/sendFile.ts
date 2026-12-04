/** Sending and reading files: encrypted before they leave the device in private chats */

import { blobUrl, blossomFallbacks } from '@nostr-post/core/blossom';
import { fail, type Result } from '@nostr-post/local';
import { mediaDim, withoutMetadata } from '@nostr-post/plugin-media/browser';
import { fetchBlossomServers, uploadBlobs } from '@nostr-post/signer';
import type { Chat } from '../chat';
import type { Attachment, ChatMessage } from '../types';

/**
 * Servers that take any file, also encrypted ones (many take only photos and videos): for users
 * without media servers of their own (kind 10063), and when theirs refuse the file
 */
const ANY_FILE_SERVERS = [
  'https://blossom.primal.net',
  'https://blossom.ditto.pub',
  'https://nostr.download',
];

const asError = (error: unknown): Error =>
  error instanceof Error ? error : new Error(String(error));

const serversOf = async (pubkey: string): Promise<string[]> => {
  const own = await fetchBlossomServers(pubkey).catch(() => []);
  return own.length > 0 ? own : ANY_FILE_SERVERS;
};

/**
 * Uploads the file to the account's media servers (each keeps a copy) and sends it. Photos lose
 * their metadata (location) first; in private chats the servers only get encrypted bytes.
 */
export async function sendFile(
  chat: Chat,
  conversation: string,
  file: File
): Promise<Result<ChatMessage>> {
  try {
    const clean = await withoutMetadata(file);
    const dim = await mediaDim(clean);
    const prepared = await chat.prepareFile(conversation, {
      data: new Uint8Array(await clean.arrayBuffer()),
      name: file.name,
      type: file.type || 'application/octet-stream',
      ...(dim ? { dim } : {}),
    });
    if (!prepared.success) return prepared;
    const { data, type, toMessage } = prepared.data;
    const servers = await serversOf(chat.pubkey);
    const uploaded = await uploadBlobs(
      [{ data, type }],
      servers,
      (event) => chat.signer.signEvent(event),
      ANY_FILE_SERVERS
    );
    if (!uploaded.success) return fail(uploaded.error);
    const [blob] = uploaded.data;
    const url = blobUrl(blob?.servers[0] ?? '', blob?.sha256 ?? '', type);
    return await chat.send(conversation, toMessage(url));
  } catch (error) {
    return fail(asError(error));
  }
}

/** Downloads without telling the server which page asks */
const download = async (url: string): Promise<Uint8Array | undefined> => {
  const response = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' }).catch(
    () => undefined
  );
  return response?.ok ? new Uint8Array(await response.arrayBuffer()) : undefined;
};

const firstOf = async (urls: readonly string[]): Promise<Uint8Array | undefined> => {
  for (const url of urls) {
    const data = await download(url);
    if (data) return data;
  }
  return undefined;
};

/** A message's file, decrypted; from its sender's other media servers when the first lost it */
export async function loadFile(
  chat: Chat,
  message: ChatMessage,
  attachment: Attachment
): Promise<Result<Blob>> {
  const { url, type } = attachment;
  const data =
    (await download(url)) ??
    (await firstOf(blossomFallbacks(url, await serversOf(message.pubkey))));
  if (!data) return fail('The file is not on its server anymore');
  const opened = await chat.openFile(message, data);
  return opened.success
    ? { success: true, data: new Blob([opened.data as Uint8Array<ArrayBuffer>], { type }) }
    : opened;
}
