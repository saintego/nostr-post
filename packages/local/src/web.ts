/**
 * @nostr-post/local/web - The outbox in the browser: IndexedDB storage, the page's outbox and
 * its runner, the queue element <nostr-post-outbox>, and what the connection allows. The relay
 * health notice and the storage manager are `/web/relay-health` and `/web/storage`.
 */

export { connectionConditions, mayDownload } from './web/connection';
export { deviceId, notifyOutboxChanged, OUTBOX_CHANGED_EVENT } from './web/device';
export { NostrPostLocalButton } from './web/localButton';
export { DEFAULT_LOCAL_MESSAGES, type LocalMessages } from './web/localMessages';
export { localStorageSettings } from './web/localSettings';
export {
  onRunningPartsChange,
  type RunningParts,
  runningParts,
  setRunningParts,
} from './web/running';
export { indexedDbStorage, requestPersistentStorage } from './web/indexedDb';
export { NostrPostOutbox } from './web/outboxElement';
export { DEFAULT_OUTBOX_MESSAGES, type OutboxMessages } from './web/outboxMessages';
export {
  browserOutbox,
  ensureOutboxRunner,
  type OutboxRunnerOptions,
  registerOutboxJobs,
  setBrowserOutboxItems,
  startOutboxRunner,
} from './web/runner';
