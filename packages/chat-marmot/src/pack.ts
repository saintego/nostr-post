/** A device's groups and keys as text, so another browser can take them over */

import type { MarmotStorage } from './storage';

type Packed = { $bytes: string } | { $int: string };

const toBase64 = (data: Uint8Array): string => {
  let text = '';
  for (const byte of data) text += String.fromCharCode(byte);
  return btoa(text);
};
const fromBase64 = (text: string): Uint8Array =>
  Uint8Array.from(atob(text), (char) => char.charCodeAt(0));

/** Stores hold bytes and bigints, which JSON doesn't */
const replace = (value: unknown): unknown => {
  if (value instanceof Uint8Array) return { $bytes: toBase64(value) } satisfies Packed;
  if (typeof value === 'bigint') return { $int: String(value) } satisfies Packed;
  if (Array.isArray(value)) return value.map(replace);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, replace(v)]));
  }
  return value;
};
const revive = (_key: string, value: unknown): unknown => {
  const packed = value as Partial<{ $bytes: string; $int: string }> | null;
  if (typeof packed?.$bytes === 'string') return fromBase64(packed.$bytes);
  return typeof packed?.$int === 'string' ? BigInt(packed.$int) : value;
};

type Stores = Record<string, Array<[string, unknown]>>;

export async function packStores(
  storage: MarmotStorage,
  names: readonly string[]
): Promise<string> {
  const stores: Stores = {};
  for (const name of names) {
    const store = storage<unknown>(name);
    stores[name] = await Promise.all(
      (await store.keys()).map(
        async (key): Promise<[string, unknown]> => [key, replace(await store.getItem(key))]
      )
    );
  }
  return JSON.stringify(stores);
}

/** Adds what isn't there yet: this device keeps its own keys */
export async function unpackStores(
  storage: MarmotStorage,
  names: readonly string[],
  packed: string
): Promise<void> {
  const stores = JSON.parse(packed, revive) as Stores;
  for (const name of names) {
    const store = storage<unknown>(name);
    const here = new Set(await store.keys());
    for (const [key, value] of stores[name] ?? []) {
      if (!here.has(key)) await store.setItem(key, value);
    }
  }
}
