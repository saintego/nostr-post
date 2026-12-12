/**
 * The offline cache's records in IndexedDB: one object store keyed by version key, with indexes
 * on the event's id, author and kind (a query reads only what may match), and on category and
 * last use (the storage budget).
 */

import type { FetchFilter } from '@stufftr/signer';
import { moveLegacyDatabase } from '../browser/legacyDatabase';
import {
  addUsage,
  type CacheBackend,
  type CachedRecord,
  emptyUsage,
  type Usage,
} from '../cacheBackend';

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

const openDb = async (name: string): Promise<IDBDatabase> => {
  await moveLegacyDatabase(name);
  const req = indexedDB.open(name, 2);
  req.onupgradeneeded = () => {
    // A cache: an older layout is dropped, not migrated
    if (req.result.objectStoreNames.contains(EVENTS)) req.result.deleteObjectStore(EVENTS);
    const events = req.result.createObjectStore(EVENTS, { keyPath: 'key' });
    events.createIndex('id', 'event.id');
    events.createIndex('pubkey', 'event.pubkey');
    events.createIndex('kind', 'event.kind');
    events.createIndex('lru', ['category', 'usedAt']);
  };
  return request(req);
};

/** Sums usage over every record with a cursor, without keeping the records */
const sumUsage = (events: IDBObjectStore): Promise<Usage> =>
  new Promise((resolve, reject) => {
    let usage = emptyUsage();
    const cursor = events.openCursor();
    cursor.onerror = () => reject(cursor.error);
    cursor.onsuccess = () => {
      const at = cursor.result;
      if (!at) return resolve(usage);
      usage = addUsage(usage, at.value as CachedRecord);
      at.continue();
    };
  });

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
export function indexedDbCache(name = 'stufftr-cache'): CacheBackend {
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
    usage: async () => sumUsage(await objectStore('readonly')),
    leastRecentlyUsed: async (category) => {
      const range = IDBKeyRange.bound([category, -Infinity], [category, Infinity]);
      const events = await objectStore('readonly');
      return (await request(events.index('lru').getAll(range))) as CachedRecord[];
    },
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
