/**
 * @nostr-post/local/web - The outbox in the browser: IndexedDB storage, the page's outbox and
 * its runner, and the queue element <nostr-post-outbox>; the relay health notice
 * <nostr-post-relay-health>; the storage manager <nostr-post-storage>
 */

export { indexedDbStorage, requestPersistentStorage } from './web/indexedDb';
export { NostrPostOutbox } from './web/outboxElement';
export { DEFAULT_OUTBOX_MESSAGES, type OutboxMessages } from './web/outboxMessages';
export {
  browserOutbox,
  connectionConditions,
  ensureOutboxRunner,
  type OutboxRunnerOptions,
  registerOutboxJobs,
  setBrowserOutboxItems,
  startOutboxRunner,
} from './web/runner';
export {
  NostrPostRelayHealth,
  type RelayHealthOtherDetail,
} from './web/relayHealthElement';
export {
  DEFAULT_RELAY_HEALTH_MESSAGES,
  type RelayHealthMessages,
} from './web/relayHealthMessages';
export { NostrPostStorage } from './web/storageElement';
export { type StorageEstimate, storageEstimate } from './web/storageEstimate';
export { DEFAULT_STORAGE_MESSAGES, type StorageMessages } from './web/storageMessages';
