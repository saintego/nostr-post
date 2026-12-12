/** Settings kept in this browser (localStorage), the part of the app's settings that doesn't sync */

import { moveLegacyKeys } from '@stufftr/signer';
import type { SettingsStore, SettingValue } from '../settings';
import { ok } from '../store';

/** Settings in localStorage under `prefix`; in private mode they last for the page */
export function localStorageSettings(prefix = 'stufftr:setting:'): SettingsStore {
  const memory = new Map<string, SettingValue>();
  const listeners = new Set<() => void>();
  const changed = () => {
    for (const listener of listeners) listener();
  };
  const read = (name: string): SettingValue | undefined => {
    try {
      moveLegacyKeys();
      const raw = localStorage.getItem(prefix + name);
      return raw === null ? undefined : (JSON.parse(raw) as SettingValue);
    } catch {
      return memory.get(name);
    }
  };
  const names = (): string[] => {
    try {
      moveLegacyKeys();
      return Object.keys(localStorage)
        .filter((k) => k.startsWith(prefix))
        .map((k) => k.slice(prefix.length));
    } catch {
      return [...memory.keys()];
    }
  };
  return {
    get: async (name) => read(name),
    all: async () => {
      const all: Record<string, SettingValue> = {};
      for (const name of names()) {
        const value = read(name);
        if (value !== undefined) all[name] = value;
      }
      return all;
    },
    set: async (name, value) => {
      try {
        localStorage.setItem(prefix + name, JSON.stringify(value));
      } catch {
        memory.set(name, value);
      }
      changed();
      return ok(undefined);
    },
    remove: async (name) => {
      try {
        localStorage.removeItem(prefix + name);
      } catch {
        memory.delete(name);
      }
      changed();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
