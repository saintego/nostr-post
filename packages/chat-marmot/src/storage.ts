/** Where an account's groups and keys are kept on the device: named key-value stores */

import { InMemoryKeyValueStore } from '@internet-privacy/marmot-ts/extra';

/** The store marmot-ts reads and writes; values may hold bytes and bigints (structured clone) */
export interface KeyValueStore<T> {
  getItem: (key: string) => Promise<T | null>;
  setItem: (key: string, value: T) => Promise<T>;
  removeItem: (key: string) => Promise<void>;
  clear: () => Promise<void>;
  keys: () => Promise<string[]>;
}

/** One store per name, e.g. `groups` */
export type MarmotStorage = <T>(name: string) => KeyValueStore<T>;

/** For tests: groups are gone when the page closes, and can't be joined again */
export function memoryStorage(): MarmotStorage {
  const stores = new Map<string, unknown>();
  return <T>(name: string): KeyValueStore<T> => {
    const store = (stores.get(name) as KeyValueStore<T>) ?? new InMemoryKeyValueStore<T>();
    stores.set(name, store);
    return store;
  };
}
