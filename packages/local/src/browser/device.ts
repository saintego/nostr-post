/**
 * This browser as one of the user's devices, for items synced between them (#466): a random id
 * kept in localStorage, and the event that tells the outbox its items changed elsewhere (another
 * device, or sync starting).
 */
import { moveLegacyKeys } from '@stufftr/signer';

const DEVICE_KEY = 'stufftr:device';

// Module state: the id when localStorage can't keep it (private mode)
let fallback: string | undefined;

const randomId = (): string =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

/** This browser's device id (random, kept in localStorage) */
export function deviceId(): string {
  try {
    moveLegacyKeys();
    const known = localStorage.getItem(DEVICE_KEY);
    if (known) return known;
    const id = randomId();
    localStorage.setItem(DEVICE_KEY, id);
    return id;
  } catch {
    fallback ??= randomId();
    return fallback;
  }
}

/** Fired on `window` when the outbox's items changed outside this page's outbox (synced items) */
export const OUTBOX_CHANGED_EVENT = 'stufftr:outbox-changed';

export function notifyOutboxChanged(): void {
  globalThis.dispatchEvent?.(new Event(OUTBOX_CHANGED_EVENT));
}
