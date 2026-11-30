/**
 * @nostr-post/local/idb - The offline cache in the browser's IndexedDB: the backend
 * (`indexedDbCache`), and `startOfflineCache` turning it on for every read
 */

export { indexedDbCache } from './idb/indexedDbCache';
export { type OfflineCache, type OfflineCacheOptions, startOfflineCache } from './idb/offlineCache';
