/**
 * Data an app keeps on this device besides the offline cache and the outbox, e.g. chats: the app
 * adds it here (`addKeptData`), and <nostr-post-storage> lists it with its size (#604). It's
 * never freed from there: the app removes it (e.g. signing out of an account).
 */

export interface KeptUsage {
  count: number;
  bytes: number;
}

export interface KeptData {
  /** Names it in `StorageMessages.kept` (translations) */
  id: string;
  /** Its name in English, when `StorageMessages.kept` has none */
  label: string;
  usage: () => Promise<KeptUsage>;
}

// Module state: what the page's apps keep, by id
const kept = new Map<string, KeptData>();
const listeners = new Set<() => void>();

export const keptData = (): KeptData[] => [...kept.values()];

/** Lists `data` (replacing one of the same id); returns how to take it off the list */
export function addKeptData(data: KeptData): () => void {
  kept.set(data.id, data);
  for (const listener of listeners) listener();
  return () => {
    if (kept.get(data.id) !== data) return;
    kept.delete(data.id);
    for (const listener of listeners) listener();
  };
}

export function onKeptDataChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const request = <T>(req: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

/** About how many bytes a stored value takes: a file's size, else its JSON */
const sizeOf = (value: unknown): number => {
  if (value instanceof Blob) return value.size;
  if (value instanceof ArrayBuffer || ArrayBuffer.isView(value)) return value.byteLength;
  try {
    return JSON.stringify(value, (_, v) => (v instanceof Blob ? `${v.size}` : v))?.length ?? 0;
  } catch {
    return 0;
  }
};

/** The records of an IndexedDB database and about their size; nothing when it doesn't exist */
async function databaseUsage(name: string, counted?: readonly string[]): Promise<KeptUsage> {
  const usage = { count: 0, bytes: 0 };
  const open = indexedDB.open(name);
  // Opening a name that doesn't exist would make it: stop that
  open.onupgradeneeded = () => open.transaction?.abort();
  const db = await request(open).catch(() => undefined);
  if (!db) return usage;
  try {
    const stores = [...db.objectStoreNames];
    if (stores.length === 0) return usage;
    const tx = db.transaction(stores, 'readonly');
    // All asked at once: the transaction ends when nothing is waiting
    const read = await Promise.all(stores.map((s) => request(tx.objectStore(s).getAll())));
    read.forEach((values, i) => {
      if (!counted || counted.includes(stores[i] as string)) usage.count += values.length;
      usage.bytes += values.reduce<number>((sum, v) => sum + sizeOf(v), 0);
    });
    return usage;
  } finally {
    db.close();
  }
}

/**
 * The records of the IndexedDB databases whose name starts with one of `prefixes`, and about
 * their size, e.g. one database per account (`nostr-post-chat:`). With `counted`, only the records
 * of those object stores are counted (e.g. messages, not what they're kept with); all take space.
 */
export async function indexedDbUsage(
  prefixes: readonly string[],
  counted?: readonly string[]
): Promise<KeptUsage> {
  if (!('indexedDB' in globalThis)) return { count: 0, bytes: 0 };
  const listed = await indexedDB.databases?.().catch(() => []);
  const names = (listed ?? []).flatMap(({ name }) =>
    name && prefixes.some((p) => name.startsWith(p)) ? [name] : []
  );
  const all = await Promise.all(names.map((name) => databaseUsage(name, counted)));
  return all.reduce((sum, u) => ({ count: sum.count + u.count, bytes: sum.bytes + u.bytes }), {
    count: 0,
    bytes: 0,
  });
}
