/**
 * Syncing drafts and settings across the user's own devices through evolustr (#466): the user's
 * Evolu database, opened with their Nostr login. The app decides what syncs (`items`, `settings`);
 * everything else stays on the device, and files never sync. Until the user turns sync on and it
 * is unlocked, everything stays local; then what syncs moves over.
 */

import type { createEvolu, EvoluSchema } from '@evolu/common';
import type { ConnectResult, Evolustr, SecretCache, Status, UserAction } from '@evolustr/client';
import type { Nip07, Relays, Signer } from '@evolustr/core';
import { DEFAULT_RELAYS } from '@nostr-post/signer';
import {
  type SettingsStore,
  type SettingValue,
  type SyncsSetting,
  splitSettings,
} from '../settings';
import type { OutboxItemStore } from '../storage';
import { type SyncsItem, splitItemStore, syncsDrafts } from '../sync';
import { deviceId, notifyOutboxChanged } from '../web/device';
import { indexedDbStorage } from '../web/indexedDb';
import { localStorageSettings } from '../web/localSettings';
import { setBrowserOutboxItems } from '../web/runner';
import type { evoluItemStore, SyncEvolu } from './evoluStores';
import type { Opened } from './open';

/** The user's choices when the vault on the relays changed */
export type VaultChoice = Parameters<Evolustr['resolveVaultChange']>[0];

/** Where sync is */
export type SyncState =
  | { state: 'off' }
  | { state: 'connecting' }
  | { state: 'ready'; status: Status | null }
  | { state: 'needsUserAction'; action: UserAction }
  | {
      state: 'vaultChanged';
      reason: 'replaced' | 'ambiguous' | 'missing';
      options: readonly VaultChoice[];
      advice?: 'useAnotherDevice';
    }
  | { state: 'error'; message: string };

export interface EvolustrSyncOptions {
  /** The app's id for evolustr; default from the page's origin (`appIdFromOrigin`) */
  appId?: string;
  /** nsite gateways the app is served from, so `<npub>.gateway` is one app on all of them */
  gateways?: string[];
  /** Relays for the vault (the database's secret, encrypted); default `DEFAULT_RELAYS` */
  relayUrls?: string[];
  /** Which outbox items sync; default drafts (`syncsDrafts`); `false`: none */
  items?: SyncsItem | false;
  /** Which settings sync, by name; default none */
  settings?: SyncsSetting;
  /** The app's own Evolu tables, so it keeps one database with the sync tables */
  appSchema?: EvoluSchema;
  /** The name passkeys show (strict mode); default the page's host */
  passkeyName?: string;
  /** Keep the browser outbox's items through sync (`setBrowserOutboxItems`); default true */
  outbox?: boolean;
  /** The user's signer for evolustr; default the NIP-07 one (`window.nostr`) when turned on */
  signer?: Signer;
  /** How evolustr reaches relays; default its pool (`poolRelays()`) */
  relays?: Relays;
  /** Where the database secret is kept on this device; default `webSecretCache()` */
  cache?: SecretCache;
  /**
   * More of Evolu's config, e.g. `transports` (the Evolu relays the database syncs through;
   * `[]` keeps it on this device)
   */
  evolu?: Omit<Parameters<typeof createEvolu>[1], 'appName' | 'appOwner'>;
}

export interface EvolustrSync {
  state: () => SyncState;
  /** Calls `listener` when the state changes */
  subscribe: (listener: (state: SyncState) => void) => () => void;
  /** Turns sync on (the user asked): connects, and remembers it for the next start */
  turnOn: () => Promise<SyncState>;
  /** After `needsUserAction`: confirms, asks the signer or a passkey, or takes the recovery phrase */
  unlock: (recoveryPhrase?: string) => Promise<SyncState>;
  /** After `vaultChanged`: the user's choice */
  resolveVaultChange: (choice: VaultChoice, recoveryPhrase?: string) => Promise<SyncState>;
  /** Turns sync off on this device; `deleteLocalData` also deletes the synced copy here */
  turnOff: (deleteLocalData?: boolean) => Promise<void>;
  /** The app's settings: those it syncs through evolustr, the others in this browser */
  settings: SettingsStore;
  /** The outbox's item store: synced items and local ones */
  items: OutboxItemStore;
  /** The evolustr client, once turned on (strict mode, recovery phrase, passkeys) */
  client: () => Evolustr | null;
  /** The app's Evolu database, once ready (its own tables and the sync tables) */
  evolu: () => SyncEvolu | null;
}

const ON_KEY = 'nostr-post:evolustr-sync';

const remembered = (): boolean => {
  try {
    return localStorage.getItem(ON_KEY) === '1';
  } catch {
    return false;
  }
};

const remember = (on: boolean): void => {
  try {
    if (on) localStorage.setItem(ON_KEY, '1');
    else localStorage.removeItem(ON_KEY);
  } catch {
    // private mode: asked again next time
  }
};

const nostr = (): Nip07 | undefined => (globalThis as { nostr?: Nip07 }).nostr;

/** Settings that go local until the synced store is ready, then to it */
const deferredSettings = (local: SettingsStore) => {
  let target: SettingsStore | undefined;
  const listeners = new Set<() => void>();
  const store: SettingsStore = {
    get: (name) => (target ?? local).get(name),
    all: () => (target ?? local).all(),
    set: (name, value) => (target ?? local).set(name, value),
    remove: (name) => (target ?? local).remove(name),
    subscribe: (listener) => {
      listeners.add(listener);
      const stop = target?.subscribe(listener);
      return () => {
        listeners.delete(listener);
        stop?.();
      };
    },
  };
  const attach = async (synced: SettingsStore, syncs: SyncsSetting) => {
    // What was set here before sync was ready moves over, unless another device has it
    const have = await synced.all();
    const mine = await local.all();
    for (const [name, value] of Object.entries(mine) as [string, SettingValue][]) {
      if (syncs(name) && have[name] === undefined) await synced.set(name, value);
    }
    target = synced;
    for (const listener of listeners) {
      synced.subscribe(listener);
      listener();
    }
  };
  return { store, attach };
};

/** Starts sync (off until the user turns it on, then on at every start); call it at app start */
export function startEvolustrSync(options: EvolustrSyncOptions = {}): EvolustrSync {
  const device = deviceId();
  const syncsItem = options.items === false ? () => false : (options.items ?? syncsDrafts);
  const syncsSetting = options.settings ?? (() => false);
  const listeners = new Set<(state: SyncState) => void>();
  let current: SyncState = { state: 'off' };
  let client: Evolustr | null = null;
  let synced: ReturnType<typeof evoluItemStore> | undefined;

  const set = (next: SyncState): SyncState => {
    current = next;
    for (const listener of listeners) listener(next);
    return next;
  };

  // Items: the synced side refuses writes until ready, so they stay local meanwhile
  const lazyItems: OutboxItemStore = {
    items: async (pubkey) => (synced ? synced.items(pubkey) : []),
    putItem: async (item) => {
      if (!synced) throw new Error('Sync is not ready');
      await synced.putItem(item);
    },
    removeItem: async (id) => synced?.removeItem(id),
  };
  const items = splitItemStore(indexedDbStorage(), lazyItems, { device, syncs: syncsItem });
  if (options.outbox !== false) {
    try {
      setBrowserOutboxItems(items);
    } catch {
      // the outbox was used before sync started: its items stay local this page
    }
  }
  const settingsBridge = deferredSettings(localStorageSettings('nostr-post:synced-setting:'));
  const combinedSettings = splitSettings(
    localStorageSettings(),
    settingsBridge.store,
    syncsSetting
  );

  let opened: Extract<Opened, { ok: true }> | undefined;
  const syncEvolu = (): SyncEvolu | null => opened?.evolu() ?? null;

  const becameReady = async (): Promise<SyncState> => {
    const evolu = syncEvolu();
    if (!evolu) return set({ state: 'error', message: 'The database did not open' });
    const stores = await import('./open');
    synced = stores.evoluItemStore(evolu);
    // Items kept here while sync was off move over, if the app syncs them
    for (const item of await indexedDbStorage().items()) {
      if (syncsItem(item)) await items.putItem(item);
    }
    synced.onChange(notifyOutboxChanged);
    notifyOutboxChanged();
    await settingsBridge.attach(stores.evoluSettingsStore(evolu), syncsSetting);
    remember(true);
    return set({ state: 'ready', status: client?.status() ?? null });
  };

  const handle = async (result: ConnectResult): Promise<SyncState> => {
    if (result.state === 'ready') return becameReady();
    if (result.state === 'needsUserAction') return set(result);
    return set({
      state: 'vaultChanged',
      reason: result.reason,
      options: result.options,
      ...(result.advice ? { advice: result.advice } : {}),
    });
  };

  const turnOn = async (): Promise<SyncState> => {
    if (!opened) {
      set({ state: 'connecting' });
      const { openEvolustr } = await import('./open');
      const next = openEvolustr(
        { ...options, relayUrls: options.relayUrls ?? DEFAULT_RELAYS },
        nostr()
      );
      if (!next.ok) return set({ state: 'error', message: next.message });
      opened = next;
      client = next.client;
    }
    set({ state: 'connecting' });
    const result = await opened.client.connect();
    return result.ok
      ? handle(result.value)
      : set({ state: 'error', message: result.error.message });
  };

  const settle = async (
    result: { ok: true } | { ok: false; error: { message: string } }
  ): Promise<SyncState> =>
    result.ok ? becameReady() : set({ state: 'error', message: result.error.message });

  // Turned on before on this device: connect again (no prompt; the secret is cached here)
  if (remembered()) {
    const start = () => void turnOn().catch(() => {});
    if (options.signer || nostr()) start();
    else document.addEventListener('nlAuth', start, { once: true });
  }

  return {
    state: () => current,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    turnOn,
    unlock: async (recoveryPhrase) => {
      if (!client) return turnOn();
      if (current.state === 'needsUserAction' && current.action === 'recoveryPhrase') {
        return settle(await client.restoreFromPhrase(recoveryPhrase ?? ''));
      }
      return settle(await client.unlock(recoveryPhrase ? { recoveryPhrase } : undefined));
    },
    resolveVaultChange: async (choice, recoveryPhrase) => {
      if (!client) return turnOn();
      return settle(
        await client.resolveVaultChange(choice, recoveryPhrase ? { recoveryPhrase } : undefined)
      );
    },
    turnOff: async (deleteLocalData = false) => {
      remember(false);
      // The synced items stay on this device, now local only
      for (const item of (await synced?.items().catch(() => [])) ?? []) {
        await indexedDbStorage().putItem(item);
      }
      synced = undefined;
      await client?.logout({ deleteLocalData });
      client = null;
      notifyOutboxChanged();
      set({ state: 'off' });
    },
    settings: combinedSettings,
    items,
    client: () => client,
    evolu: () => (current.state === 'ready' ? syncEvolu() : null),
  };
}
