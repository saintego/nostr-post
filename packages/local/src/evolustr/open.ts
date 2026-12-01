/**
 * Opening evolustr and the app's Evolu database: loaded only when the user turns sync on
 * (`startEvolustrSync`), so apps that start sync off don't load Evolu or evolustr before.
 */

import { AppName, createEvolu, type EvoluSchema } from '@evolu/common';
import { createEvoluDeps, createRun } from '@evolu/web';
import {
  createEvolustr,
  detectCapableSigner,
  type Evolustr,
  evoluDatabases,
  type SecretCache,
  webSecretCache,
} from '@evolustr/client';
import {
  appIdFromOrigin,
  type Nip07,
  nip07Signer,
  poolRelays,
  type Relays,
  type Signer,
  webauthnPasskeys,
} from '@evolustr/core';
import { evoluItemStore, evoluSettingsStore, type SyncEvolu } from './evoluStores';
import { type LocalSyncSchema, localSyncSchema } from './schema';

export { evoluItemStore, evoluSettingsStore };

type Upsert = (table: unknown, values: unknown, options?: Record<string, unknown>) => unknown;

/**
 * evolustr 0.1.0 waits for an upsert's `onComplete`, which Evolu 8.30 (the version it pins)
 * calls `onSuccess`: without this its writes never finish and `connect()` hangs.
 * TODO(saintego/evolustr#73): remove once evolustr passes `onSuccess`.
 */
const withOnComplete = <E extends object>(evolu: E): E => {
  const upsert = (evolu as { upsert: Upsert }).upsert;
  return Object.assign(Object.create(evolu) as E, {
    upsert: (table: unknown, values: unknown, options?: Record<string, unknown>) =>
      upsert.call(
        evolu,
        table,
        values,
        typeof options?.onComplete === 'function' && !options.onSuccess
          ? { ...options, onSuccess: options.onComplete }
          : options
      ),
  });
};

export interface OpenOptions {
  appId?: string;
  gateways?: string[];
  relayUrls: string[];
  appSchema?: EvoluSchema;
  passkeyName?: string;
  signer?: Signer;
  relays?: Relays;
  cache?: SecretCache;
  evolu?: Omit<Parameters<typeof createEvolu>[1], 'appName' | 'appOwner'>;
}

export type Opened =
  | { ok: true; client: Evolustr; evolu: () => SyncEvolu | null }
  | { ok: false; message: string };

/** The evolustr client over the app's database (its tables and the sync tables) */
export function openEvolustr(options: OpenOptions, nip07: Nip07 | undefined): Opened {
  const signer = options.signer ?? (nip07 ? nip07Signer(nip07) : undefined);
  if (!signer) return { ok: false, message: 'Sign in first' };
  const found = options.appId
    ? { ok: true as const, value: options.appId }
    : appIdFromOrigin(location.origin, options.gateways ?? []);
  if (!found.ok) return { ok: false, message: found.error.message };
  const run = createRun(createEvoluDeps());
  const databases = evoluDatabases({
    appId: found.value,
    schema: { ...(options.appSchema ?? {}), ...localSyncSchema } as LocalSyncSchema,
    createEvolu: async ({ schema, appOwner, appName }) =>
      withOnComplete(
        await run.ok(
          createEvolu(schema, {
            ...options.evolu,
            appName: AppName.orThrow(appName),
            appOwner,
            onDatabaseDeleted: () => {},
          })
        )
      ),
  });
  const client = createEvolustr(
    {
      signer,
      relays: options.relays ?? poolRelays(),
      openDatabase: databases.open,
      cache: options.cache ?? webSecretCache(),
      passkeys: webauthnPasskeys({ rpName: options.passkeyName ?? location.hostname }),
      ...(nip07 && !options.signer ? { capableSigner: detectCapableSigner(nip07) } : {}),
    },
    { appId: found.value, relayUrls: options.relayUrls }
  );
  return {
    ok: true,
    client,
    // The open database, seen through its sync tables (the app's own are the app's)
    evolu: () => (databases.current() as unknown as SyncEvolu | null) ?? null,
  };
}
