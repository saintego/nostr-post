/**
 * A generation's rows in an Evolu shared owner, made from the group's secret: whoever has the
 * secret syncs them, through Evolu relays that only see encrypted changes.
 */

import {
  createIdFromString,
  createOwnerWebSocketTransport,
  createQueryBuilder,
  createSharedOwner,
  type Evolu,
  OwnerSecret,
  RelayUrl,
  type SharedOwner,
} from '@evolu/common';
import type { SignedEvent } from '@nostr-post/signer';
import type { GenerationKeys } from '../private/keys';
import type { SharedRows } from '../private/sharedStore';
import { type SpaceSchema, spaceSchema } from './schema';

/** Any Evolu database whose schema includes the spaces' table */
export type SpaceEvolu = Evolu<SpaceSchema>;

const query = createQueryBuilder(spaceSchema);

const rowsOf = (owner: SharedOwner) =>
  query((db) =>
    db
      .selectFrom('npSpaceEvent')
      .select(['json'])
      .where('ownerId', '=', owner.id)
      .where('isDeleted', 'is not', 1)
  );

const parse = (json: string | null): SignedEvent[] => {
  try {
    return json === null ? [] : [JSON.parse(json) as SignedEvent];
  } catch {
    return [];
  }
};

/** Opens generations' rows in `evolu`, synced through `relays` (Evolu relays, `wss://…`) */
export const evoluRows =
  (evolu: SpaceEvolu, relays: readonly string[]) =>
  (keys: GenerationKeys): SharedRows => {
    const owner = createSharedOwner(OwnerSecret.orThrow(keys.ownerSecret));
    const [first, ...others] = relays.map((url) =>
      createOwnerWebSocketTransport({ url: RelayUrl.orThrow(new URL(url).href), ownerId: owner.id })
    );
    const stop = first ? evolu.useOwner(owner, { transports: [first, ...others] }) : () => {};
    const rows = rowsOf(owner);
    return {
      all: async () => (await evolu.loadQuery(rows)).flatMap((row) => parse(row.json)),
      put: (wrapper) =>
        new Promise((resolve, reject) => {
          const wrapperId = wrapper.tags.find((t) => t[0] === 'd')?.[1] ?? wrapper.id;
          evolu.upsert(
            'npSpaceEvent',
            {
              id: createIdFromString(`np-space:${wrapperId}`) as never,
              wrapperId: wrapperId as never,
              json: JSON.stringify(wrapper),
              isDeleted: 0,
            },
            { owner, onSuccess: resolve, onError: reject }
          );
        }),
      onChange: (listener) => evolu.subscribeQuery(rows)(listener),
      size: async () => {
        const usage = await evolu.loadOwnerUsage(owner);
        return usage.ok ? Number(usage.value?.storedBytes ?? 0) : 0;
      },
      remove: async () => {
        const deleted = await evolu.deleteOwner(owner);
        if (!deleted.ok) throw new Error(`Couldn't remove the space: ${deleted.error.type}`);
      },
      stop,
    };
  };
