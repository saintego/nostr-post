/** A chat store in the browser's IndexedDB, one database per account */

import { moveLegacyDatabase } from '@stufftr/local/browser';
import type { ChatStore } from '../store';
import type { ChatMessage, Conversation } from '../types';

const request = <T>(req: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

const openDb = async (name: string): Promise<IDBDatabase> => {
  await moveLegacyDatabase(name);
  const req = indexedDB.open(name, 1);
  req.onupgradeneeded = () => {
    const db = req.result;
    db.createObjectStore('conversations', { keyPath: 'id' });
    db.createObjectStore('messages', { keyPath: ['conversation', 'id'] }).createIndex(
      'conversation',
      'conversation'
    );
    db.createObjectStore('known');
  };
  return request(req);
};

type StoreName = 'conversations' | 'messages' | 'known';

/** The account's chats on this device. Messages are kept decrypted, so the device reads them offline. */
export function indexedDbChatStore(pubkey: string): ChatStore {
  let db: Promise<IDBDatabase> | undefined;
  const store = async (name: StoreName, mode: IDBTransactionMode) => {
    db ??= openDb(`stufftr-chat:${pubkey}`);
    return (await db).transaction(name, mode).objectStore(name);
  };
  return {
    conversations: async () =>
      (await request((await store('conversations', 'readonly')).getAll())) as Conversation[],
    putConversation: async (conversation) => {
      await request((await store('conversations', 'readwrite')).put(conversation));
    },
    messages: async (id) => {
      const messages = await store('messages', 'readonly');
      const found =
        id === undefined ? messages.getAll() : messages.index('conversation').getAll(id);
      return (await request(found)) as ChatMessage[];
    },
    putMessage: async (message) => {
      await request((await store('messages', 'readwrite')).put(message));
    },
    removeMessage: async (conversation, id) => {
      await request((await store('messages', 'readwrite')).delete([conversation, id]));
    },
    removeConversation: async (id) => {
      await request((await store('conversations', 'readwrite')).delete(id));
      const range = IDBKeyRange.bound([id], [id, []]);
      await request((await store('messages', 'readwrite')).delete(range));
    },
    isKnown: async (id) =>
      (await request((await store('known', 'readonly')).getKey(id))) !== undefined,
    markKnown: async (id) => {
      await request((await store('known', 'readwrite')).put(1, id));
    },
    clear: async () => {
      for (const name of ['conversations', 'messages', 'known'] as const) {
        await request((await store(name, 'readwrite')).clear());
      }
    },
  };
}
