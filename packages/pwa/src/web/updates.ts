/**
 * The service worker from the page: registering it, and the update flow. A new version waits
 * until the user chooses "Reload" (`<nostr-post-update>`), then takes over and the page reloads.
 */

import { PWA_MESSAGE } from '../precache';

export type UpdateState = 'none' | 'available' | 'applying';

export interface PwaUpdates {
  state(): UpdateState;
  subscribe(listener: (state: UpdateState) => void): () => void;
  /** Takes the new version and reloads */
  apply(): void;
  /** Asks the server for a new version now (also done when the app comes back to the screen) */
  check(): Promise<void>;
}

export interface RegisterOptions {
  /** `module` for an ES module worker; default `classic` (it may `importScripts` from a CDN) */
  type?: 'classic' | 'module';
  scope?: string;
}

let state: UpdateState = 'none';
let registration: ServiceWorkerRegistration | undefined;
const listeners = new Set<(state: UpdateState) => void>();

const set = (next: UpdateState) => {
  state = next;
  for (const listener of listeners) listener(next);
};

/** A new version installed while an older one runs the page: it waits for the user */
const watch = (reg: ServiceWorkerRegistration) => {
  if (reg.waiting && navigator.serviceWorker.controller) set('available');
  reg.addEventListener('updatefound', () => {
    const next = reg.installing;
    next?.addEventListener('statechange', () => {
      if (next.state === 'installed' && navigator.serviceWorker.controller) set('available');
    });
  });
};

/** The app's updates (one per page); `registerServiceWorker` starts them */
export const pwaUpdates = (): PwaUpdates => ({
  state: () => state,
  subscribe: (listener) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  apply: () => {
    const waiting = registration?.waiting;
    if (!waiting) return;
    set('applying');
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), {
      once: true,
    });
    waiting.postMessage(PWA_MESSAGE.skipWaiting);
  },
  check: async () => {
    await registration?.update().catch(() => {});
  },
});

/**
 * Registers the app's service worker (default `./sw.js`, as the `/vite` plugin writes it) and
 * watches for new versions. Does nothing where service workers aren't available (an http page,
 * some app wrappers).
 */
export async function registerServiceWorker(
  url = './sw.js',
  options: RegisterOptions = {}
): Promise<PwaUpdates> {
  const updates = pwaUpdates();
  if (!('serviceWorker' in navigator)) return updates;
  try {
    registration = await navigator.serviceWorker.register(url, {
      type: options.type ?? 'classic',
      ...(options.scope ? { scope: options.scope } : {}),
    });
    watch(registration);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void updates.check();
    });
  } catch {
    // no service worker: the app works online as a page
  }
  return updates;
}
