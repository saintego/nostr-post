/**
 * @nostr-post/pwa/web - The installable app in the page (#456): registering the service worker
 * and its update flow, installing, taking shares, and the elements <nostr-post-install>,
 * <nostr-post-update> and <nostr-post-offline> (`@nostr-post/ui` primitives, parts, messages).
 */

import './web/installElement';
import './web/offlineElement';
import './web/updateElement';

export {
  type InstallState,
  installState,
  isStandalone,
  onInstallChange,
  promptInstall,
} from './web/install';
export { DEFAULT_INSTALL_MESSAGES, type InstallMessages } from './web/installMessages';
export { NostrPostInstall } from './web/installElement';
export { DEFAULT_OFFLINE_MESSAGES, type OfflineMessages } from './web/offlineMessages';
export { NostrPostOffline } from './web/offlineElement';
export { onShare, SHARE_EVENT, shareIntoPage, takeSharedPayload } from './web/shares';
export { DEFAULT_UPDATE_MESSAGES, type UpdateMessages } from './web/updateMessages';
export { NostrPostUpdate } from './web/updateElement';
export {
  type PwaUpdates,
  pwaUpdates,
  type RegisterOptions,
  registerServiceWorker,
  type UpdateState,
} from './web/updates';
