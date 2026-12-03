/**
 * @nostr-post/cdn - pwa: making a page an installable app (@nostr-post/pwa): <nostr-post-install>,
 * <nostr-post-update>, <nostr-post-offline>, registering the service worker, shares from other
 * apps, the web app manifest. The service worker itself is `pwa-sw.js` (a classic script for
 * `importScripts`).
 */

import '@nostr-post/pwa/web';

export {
  buildWebManifest,
  isEmptyShare,
  type SharedFile,
  type SharedPayload,
  sharedLinks,
  sharedText,
  shareTargetEntry,
  themeColorMeta,
  type WebManifestOptions,
} from '@nostr-post/pwa';
export {
  installState,
  isStandalone,
  onShare,
  promptInstall,
  pwaUpdates,
  registerServiceWorker,
  SHARE_EVENT,
  shareIntoPage,
  takeSharedPayload,
} from '@nostr-post/pwa/browser';
export {
  DEFAULT_INSTALL_MESSAGES,
  DEFAULT_OFFLINE_MESSAGES,
  DEFAULT_UPDATE_MESSAGES,
} from '@nostr-post/pwa/web';
