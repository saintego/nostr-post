/** The device's database of private spaces, for apps without an Evolu database of their own */

import { AppName, createAppOwner, createEvolu, OwnerSecret } from '@evolu/common';
import { createEvoluDeps, createRun } from '@evolu/web';
import { toHex } from '../private/keys';
import type { SpaceEvolu } from './rows';
import { spaceSchema } from './schema';

const KEY = 'nostr-post:spaces-owner';

/** The database's own owner: only on this device, never synced */
const deviceSecret = (): Uint8Array => {
  const kept = localStorage.getItem(KEY);
  if (kept) return Uint8Array.from(kept.match(/../g) ?? [], (pair) => Number.parseInt(pair, 16));
  const made = crypto.getRandomValues(new Uint8Array(32));
  localStorage.setItem(KEY, toHex(made));
  return made;
};

export async function openSpaceDatabase(): Promise<SpaceEvolu> {
  const run = createRun(createEvoluDeps());
  return run.ok(
    createEvolu(spaceSchema, {
      appName: AppName.orThrow('nostr-post-spaces'),
      appOwner: createAppOwner(OwnerSecret.orThrow(deviceSecret())),
      transports: [],
    })
  );
}
