/**
 * @nostr-post/local/web/storage - the storage manager <nostr-post-storage>, on its own so apps
 * that don't show it don't load it
 */

export { NostrPostStorage } from './storageElement';
export { type StorageEstimate, storageEstimate } from './storageEstimate';
export { DEFAULT_STORAGE_MESSAGES, type StorageMessages } from './storageMessages';
