/**
 * IndexedDB databases from before the rename (#648): `nostr-post-outbox` is `stufftr-outbox` now,
 * `nostr-post-chat:<pubkey>` is `stufftr-chat:<pubkey>`, and so on. Before a database is opened
 * the first time, one with the old name is copied over (stores, indexes, records) and deleted, so
 * only the new names are read and written.
 */

const LEGACY = 'nostr-post';
const CURRENT = 'stufftr';

/** The name a database had before the rename; undefined for a name that isn't ours */
export const legacyDatabaseName = (name: string): string | undefined =>
  name.startsWith(CURRENT) ? `${LEGACY}${name.slice(CURRENT.length)}` : undefined;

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

interface StoreCopy {
  name: string;
  keyPath: string | string[] | null;
  autoIncrement: boolean;
  indexes: { name: string; keyPath: string | string[]; unique: boolean; multiEntry: boolean }[];
  keys: IDBValidKey[];
  values: unknown[];
}

const readStore = async (db: IDBDatabase, name: string): Promise<StoreCopy> => {
  const store = db.transaction(name, 'readonly').objectStore(name);
  const indexes = Array.from(store.indexNames, (index) => {
    const { keyPath, unique, multiEntry } = store.index(index);
    return { name: index, keyPath, unique, multiEntry };
  });
  const [keys, values] = await Promise.all([request(store.getAllKeys()), request(store.getAll())]);
  const { keyPath, autoIncrement } = store;
  return { name, keyPath, autoIncrement, indexes, keys, values };
};

async function copy(from: string, to: string): Promise<void> {
  const old = await request(indexedDB.open(from));
  try {
    const stores = await Promise.all(Array.from(old.objectStoreNames, (n) => readStore(old, n)));
    const open = indexedDB.open(to, old.version);
    open.onupgradeneeded = () => {
      for (const s of stores) {
        const options = { autoIncrement: s.autoIncrement, keyPath: s.keyPath ?? undefined };
        const store = open.result.createObjectStore(s.name, options);
        for (const { name, keyPath, unique, multiEntry } of s.indexes) {
          store.createIndex(name, keyPath, { unique, multiEntry });
        }
      }
    };
    const db = await request(open);
    try {
      if (stores.length === 0) return;
      const tx = db.transaction(
        stores.map((s) => s.name),
        'readwrite'
      );
      for (const s of stores) {
        const store = tx.objectStore(s.name);
        s.values.forEach((value, i) => {
          if (s.keyPath === null) store.put(value, s.keys[i]);
          else store.put(value);
        });
      }
      await done(tx);
    } finally {
      db.close();
    }
  } finally {
    old.close();
  }
}

async function move(name: string): Promise<void> {
  const legacy = legacyDatabaseName(name);
  if (!legacy || typeof indexedDB === 'undefined' || !indexedDB.databases) return;
  const names = new Set((await indexedDB.databases()).map((d) => d.name));
  if (!names.has(legacy)) return;
  if (!names.has(name)) {
    try {
      await copy(legacy, name);
    } catch {
      // Keep the old database for the next try; drop the partial copy
      await request(indexedDB.deleteDatabase(name)).catch(() => undefined);
      return;
    }
  }
  await request(indexedDB.deleteDatabase(legacy));
}

// Module state: one move per database name and page
const moves = new Map<string, Promise<void>>();

/**
 * Moves the database `name` had before the rename to `name`, once per page; resolves when it's
 * done (also when there was nothing to move or the browser can't list databases). Await it
 * before opening `name`.
 */
export function moveLegacyDatabase(name: string): Promise<void> {
  let moving = moves.get(name);
  if (!moving) {
    moving = move(name).catch(() => undefined);
    moves.set(name, moving);
  }
  return moving;
}
