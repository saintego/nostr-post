/**
 * @nostr-post/local/idb - The offline cache in the browser's IndexedDB: the backend
 * (`indexedDbCache`), and `startOfflineCache` turning it on for every read
 */

export { indexedDbCache } from './idb/indexedDbCache';
export {
  type DownloadWhen,
  type OfflineCache,
  type OfflineCacheOptions,
  savedBudget,
  startOfflineCache,
} from './idb/offlineCache';
