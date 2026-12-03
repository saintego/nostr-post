/** A group chat's private space: what its members publish there, only they can read */

import type { Result } from '@nostr-post/local';
import type { GenerationKeys } from '@nostr-post/local/private';
import {
  addSpace,
  type SharedRows,
  type SharedStore,
  sharedStore,
} from '@nostr-post/local/private';
import type { Chat } from './chat';
import { type GroupKeys, groupKeys } from './groupKeys';

export interface GroupSpace {
  store: SharedStore;
  keys: GroupKeys;
  /** Makes the first keys (an admin), or asks an admin for them */
  start: () => Promise<Result<unknown>>;
  stop: () => void;
}

/**
 * Opens a group chat's space, so composers offer it and views read it. `open` keeps its rows:
 * `evoluRows` of `@nostr-post/local/evolu` syncs them between the members.
 */
export function groupSpace(
  chat: Chat,
  conversation: string,
  name: string,
  open: (keys: GenerationKeys) => SharedRows
): GroupSpace {
  const keys = groupKeys(chat, conversation);
  const store = sharedStore({ name: conversation, keys, open });
  const remove = addSpace({ id: conversation, name, store });
  return {
    store,
    keys,
    start: async () => {
      if (keys.ring().length > 0) return { success: true, data: undefined };
      return keys.canRotate() ? keys.rotate() : keys.request();
    },
    stop: () => {
      remove();
      store.stop();
      keys.stop();
    },
  };
}
