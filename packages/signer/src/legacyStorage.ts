/**
 * Browser storage from before the rename (#648): keys that started with `nostr-post` start with
 * `stufftr` now (`nostr-post:accounts` → `stufftr:accounts`, `nostr-post-chat:…` →
 * `stufftr-chat:…`). They're moved once, so only the new names are read and written.
 */

const LEGACY = 'nostr-post';
const CURRENT = 'stufftr';

/** The new name of a key from before the rename; undefined for any other key */
export const renamedKey = (key: string): string | undefined =>
  key.startsWith(LEGACY) ? `${CURRENT}${key.slice(LEGACY.length)}` : undefined;

// Module state: storages already moved in this page
const moved = new WeakSet<object>();

/**
 * Moves the keys from before the rename to their new names, once per storage and page; a key
 * that has a value under its new name already keeps it. Call it before reading storage.
 */
export function moveLegacyKeys(storage?: Storage): void {
  try {
    const store = storage ?? (typeof localStorage === 'undefined' ? undefined : localStorage);
    if (!store || moved.has(store)) return;
    moved.add(store);
    const keys = Array.from({ length: store.length }, (_, i) => store.key(i));
    for (const key of keys) {
      const renamed = key === null ? undefined : renamedKey(key);
      if (key === null || renamed === undefined) continue;
      const value = store.getItem(key);
      if (value !== null && store.getItem(renamed) === null) store.setItem(renamed, value);
      store.removeItem(key);
    }
  } catch {
    // No storage (private mode, a sandboxed frame): nothing to move
  }
}
