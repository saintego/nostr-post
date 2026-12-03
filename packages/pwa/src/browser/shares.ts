/**
 * Shares into the page: from the share target (the service worker kept it and opened the page
 * with `?share=<id>`), or from anything else that dispatches `SHARE_EVENT` with a payload (a
 * native app wrapper, the page's own paste or drop).
 */

import type { SharedPayload } from '../share';
import { takeShare } from '../shareStore';

/** `window` event whose `detail` is a `SharedPayload` */
export const SHARE_EVENT = 'nostr-post:share';

/** Hands a share to the page, as the share target does (for wrappers, paste, drop) */
export function shareIntoPage(payload: SharedPayload): void {
  window.dispatchEvent(new CustomEvent<SharedPayload>(SHARE_EVENT, { detail: payload }));
}

/**
 * The share the page was opened with, if any (once: it's removed from the URL and the store).
 * `undefined` when there's none; `null` when one came but couldn't be kept.
 */
export async function takeSharedPayload(): Promise<SharedPayload | null | undefined> {
  const url = new URL(location.href);
  const id = url.searchParams.get('share');
  if (!id) return undefined;
  url.searchParams.delete('share');
  history.replaceState(history.state, '', url.href);
  if (id === 'failed') return null;
  return (await takeShare(id).catch(() => undefined)) ?? null;
}

/**
 * Calls `listener` with each share: the one the page was opened with, then any dispatched later.
 * Returns a function that stops listening.
 */
export function onShare(listener: (payload: SharedPayload) => void): () => void {
  const fromEvent = (event: Event) => listener((event as CustomEvent<SharedPayload>).detail);
  window.addEventListener(SHARE_EVENT, fromEvent);
  void takeSharedPayload().then((payload) => {
    if (payload) listener(payload);
  });
  return () => window.removeEventListener(SHARE_EVENT, fromEvent);
}
