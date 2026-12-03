/** Sending and reading files: encrypted before they leave the device in private chats */

import type { Result } from '@nostr-post/local';
import { fail } from '@nostr-post/local';
import { mediaDim, uploadMedia, withoutMetadata } from '@nostr-post/plugin-media/browser';
import type { Chat } from '../chat';
import type { Attachment, ChatMessage } from '../types';

const asError = (error: unknown): Error =>
  error instanceof Error ? error : new Error(String(error));

/**
 * Uploads the file to the user's media servers and sends it. Photos lose their metadata
 * (location) first; in private chats the server only gets encrypted bytes.
 */
export async function sendFile(
  chat: Chat,
  conversation: string,
  file: File,
  onProgress?: (fraction: number) => void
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
    const blob = new File([data as Uint8Array<ArrayBuffer>], 'file', { type });
    const { url } = await uploadMedia(blob, {
      config: { keepMetadata: true },
      ...(onProgress ? { onProgress } : {}),
    });
    return await chat.send(conversation, toMessage(url));
  } catch (error) {
    return fail(asError(error));
  }
}

/** A message's file, downloaded without telling its server where from, and decrypted */
export async function loadFile(
  chat: Chat,
  message: ChatMessage,
  attachment: Attachment
): Promise<Result<Blob>> {
  try {
    const response = await fetch(attachment.url, {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
    if (!response.ok) return fail(`The server answered ${response.status}`);
    const opened = await chat.openFile(message, new Uint8Array(await response.arrayBuffer()));
    if (!opened.success) return opened;
    const data = opened.data as Uint8Array<ArrayBuffer>;
    return { success: true, data: new Blob([data], { type: attachment.type }) };
  } catch (error) {
    return fail(asError(error));
  }
}
