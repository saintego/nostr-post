/**
 * @nostr-post/pwa/web - The installable app's elements (#456): <nostr-post-install>,
 * <nostr-post-update> and <nostr-post-offline> (`@nostr-post/ui` primitives, parts, messages).
 * They build on `/browser` (registering the service worker, installing, shares), which an app
 * with its own UI uses without them.
 */

import './web/installElement';
import './web/offlineElement';
import './web/updateElement';

export { DEFAULT_INSTALL_MESSAGES, type InstallMessages } from './web/installMessages';
export { NostrPostInstall } from './web/installElement';
export { DEFAULT_OFFLINE_MESSAGES, type OfflineMessages } from './web/offlineMessages';
export { NostrPostOffline } from './web/offlineElement';
export { DEFAULT_UPDATE_MESSAGES, type UpdateMessages } from './web/updateMessages';
export { NostrPostUpdate } from './web/updateElement';
