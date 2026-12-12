import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { indexedDbStorage } from './indexedDb';
import { legacyDatabaseName, moveLegacyDatabase } from './legacyDatabase';

const request = <T>(req: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

/** A database with the old outbox's layout and one item and one file in it */
async function oldOutbox(name: string): Promise<void> {
  const open = indexedDB.open(name, 1);
  open.onupgradeneeded = () => {
    open.result.createObjectStore('items', { keyPath: 'id' }).createIndex('pubkey', 'pubkey');
    open.result.createObjectStore('files');
  };
  const db = await request(open);
  const tx = db.transaction(['items', 'files'], 'readwrite');
  tx.objectStore('items').put({ id: 'a', pubkey: 'pk', createdAt: 1 });
  tx.objectStore('files').put('file', 'a/0');
  await new Promise((resolve) => {
    tx.oncomplete = resolve;
  });
  db.close();
}

const names = async () => (await indexedDB.databases()).map((d) => d.name);

describe('databases from before the rename (#648)', () => {
  it('names the old database', () => {
    expect(legacyDatabaseName('stufftr-chat:pk')).toBe('nostr-post-chat:pk');
    expect(legacyDatabaseName('other')).toBeUndefined();
  });

  it('moves the outbox to its new name, once', async () => {
    await oldOutbox('nostr-post-outbox');
    const outbox = indexedDbStorage();
    expect(await outbox.items('pk')).toEqual([{ id: 'a', pubkey: 'pk', createdAt: 1 }]);
    expect(await outbox.file('a/0')).toBe('file');
    expect(await names()).toContain('stufftr-outbox');
    expect(await names()).not.toContain('nostr-post-outbox');
  });

  it('keeps a database that has the new name already', async () => {
    await oldOutbox('nostr-post-test');
    await request(indexedDB.open('stufftr-test', 1)).then((db) => db.close());
    await moveLegacyDatabase('stufftr-test');
    expect(await names()).not.toContain('nostr-post-test');
    const db = await request(indexedDB.open('stufftr-test'));
    expect([...db.objectStoreNames]).toEqual([]);
    db.close();
  });
});
