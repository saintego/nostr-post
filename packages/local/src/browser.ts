/**
 * @stufftr/local/browser - The outbox and the device in the browser, without UI (no Lit, no
 * elements): the page's outbox and its runner, IndexedDB storage, what the connection allows, and
 * what runs in this page. For any UI: the `/web` elements, React, an app's own.
 */

export { connectionConditions, mayDownload } from './browser/connection';
export { deviceId, notifyOutboxChanged, OUTBOX_CHANGED_EVENT } from './browser/device';
export { indexedDbStorage, requestPersistentStorage } from './browser/indexedDb';
export {
  addKeptData,
  indexedDbUsage,
  type KeptData,
  type KeptUsage,
  keptData,
  onKeptDataChange,
} from './browser/keptData';
export { legacyDatabaseName, moveLegacyDatabase } from './browser/legacyDatabase';
export { localStorageSettings } from './browser/localSettings';
export {
  browserOutbox,
  ensureOutboxRunner,
  type OutboxRunnerOptions,
  registerOutboxJobs,
  setBrowserOutboxItems,
  startOutboxRunner,
} from './browser/runner';
export {
  onRunningPartsChange,
  type RunningParts,
  runningParts,
  setRunningParts,
} from './browser/running';
export { type StorageEstimate, storageEstimate } from './browser/storageEstimate';
export { waitingCount } from './browser/waiting';
