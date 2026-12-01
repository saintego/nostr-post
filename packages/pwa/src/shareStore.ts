/**
 * Shares waiting for the page: the service worker receives a share before the page is open, so it
 * keeps it in IndexedDB (files too) and the page takes it once open. Used by `/sw` and `/web`.
 */

import type { SharedPayload } from './share';

const DB = 'nostr-post-pwa';
const STORE = 'shares';
/** A share the page never took is dropped after a day */
const KEEP_MS = 24 * 60 * 60 * 1000;

interface StoredShare {
  id: string;
  at: number;
  payload: SharedPayload;
}

const open = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const run = async <T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> => {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = action(db.transaction(STORE, mode).objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
};

const newId = (): string =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36)}`;

/** Keeps a share for the page; its id goes in the page's URL (`?share=<id>`) */
export async function putShare(payload: SharedPayload): Promise<string> {
  const id = newId();
  const all = await run('readonly', (store) => store.getAll() as IDBRequest<StoredShare[]>);
  for (const old of all.filter((s) => Date.now() - s.at > KEEP_MS)) {
    await run('readwrite', (store) => store.delete(old.id));
  }
  await run('readwrite', (store) =>
    store.put({ id, at: Date.now(), payload } satisfies StoredShare)
  );
  return id;
}

/** The share with this id, removed as it's taken (each share is handled once) */
export async function takeShare(id: string): Promise<SharedPayload | undefined> {
  const found = await run(
    'readonly',
    (store) => store.get(id) as IDBRequest<StoredShare | undefined>
  );
  if (found) await run('readwrite', (store) => store.delete(id));
  return found?.payload;
}
