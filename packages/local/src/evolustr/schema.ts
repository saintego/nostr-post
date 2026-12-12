/**
 * The tables synced outbox items and settings live in, merged into an app's Evolu schema (an
 * app that uses evolustr for its own data keeps one database). Settings follow the shard
 * signer's model: a row per setting, its name and a JSON value.
 */

import { String as EvoluString, id, NonEmptyTrimmedString100 } from '@evolu/common';

export const localSyncSchema = {
  /** An outbox item (a draft by default), as JSON; `itemId` is the item's own id */
  strOutboxItem: {
    id: id('StrOutboxItem'),
    itemId: NonEmptyTrimmedString100,
    pubkey: NonEmptyTrimmedString100,
    json: EvoluString,
  },
  /** A setting the app syncs: its name and JSON value */
  strSetting: {
    id: id('StrSetting'),
    name: NonEmptyTrimmedString100,
    value: EvoluString,
  },
} as const;

export type LocalSyncSchema = typeof localSyncSchema;
