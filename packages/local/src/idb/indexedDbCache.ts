/**
 * The offline cache's records in IndexedDB: one object store keyed by version key, with indexes
 * on the event's id, author and kind, so a query reads only what may match.
 */

import type { FetchFilter } from '@nostr-post/signer';
import type { CacheBackend, CachedRecord } from '../cacheStore';

const EVENTS = 'events';

const request = <T>(req: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

const done = (tx: IDBTransaction): Promise<void> =>
  new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });

const openDb = (name: string): Promise<IDBDatabase> => {
  const req = indexedDB.open(name, 1);
  req.onupgradeneeded = () => {
    const events = req.result.createObjectStore(EVENTS, { keyPath: 'key' });
    events.createIndex('id', 'event.id');
    events.createIndex('pubkey', 'event.pubkey');
    events.createIndex('kind', 'event.kind');
  };
  return request(req);
};

/** The records an index has for each value */
const byIndex = async (
  events: IDBObjectStore,
  index: string,
  values: Array<string | number>
): Promise<CachedRecord[]> =>
  (
    await Promise.all(
      values.map((v) => request(events.index(index).getAll(v)) as Promise<CachedRecord[]>)
    )
  ).flat();

/** The offline cache's records in IndexedDB database `name` */
export function indexedDbCache(name = 'nostr-post-cache'): CacheBackend {
  let db: Promise<IDBDatabase> | undefined;
  const objectStore = async (mode: IDBTransactionMode) => {
    db ??= openDb(name);
    return (await db).transaction(EVENTS, mode).objectStore(EVENTS);
  };
  return {
    candidates: async (filter: FetchFilter) => {
      const events = await objectStore('readonly');
      if (filter.ids?.length) return byIndex(events, 'id', filter.ids);
      if (filter.authors?.length) return byIndex(events, 'pubkey', filter.authors);
      if (filter.kinds?.length) return byIndex(events, 'kind', filter.kinds);
      return (await request(events.getAll())) as CachedRecord[];
    },
    get: async (key) =>
      (await request((await objectStore('readonly')).get(key))) as CachedRecord | undefined,
    put: async (record) => {
      await request((await objectStore('readwrite')).put(record));
    },
    remove: async (keys) => {
      if (keys.length === 0) return;
      const events = await objectStore('readwrite');
      for (const key of keys) events.delete(key);
      await done(events.transaction);
    },
    all: async () => (await request((await objectStore('readonly')).getAll())) as CachedRecord[],
    touch: async (keys, at) => {
      if (keys.length === 0) return;
      const events = await objectStore('readwrite');
      for (const key of keys) {
        const read = events.get(key);
        read.onsuccess = () => {
          const record = read.result as CachedRecord | undefined;
          if (record && record.usedAt < at) events.put({ ...record, usedAt: at });
        };
      }
      await done(events.transaction);
    },
  };
}
