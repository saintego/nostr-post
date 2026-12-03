/**
 * What the previews' "On this device" popup manages: the offline cache, and sync (off until the
 * user turns it on). Started before the outbox is first used, so its drafts can sync. Also adds
 * "Embed / Share" to posts' menus.
 */

import { startEvolustrSync } from '@nostr-post/local/evolustr';
import { startOfflineCache } from '@nostr-post/local/idb';

if (typeof window !== 'undefined') {
  startOfflineCache();
  startEvolustrSync({ gateways: ['nsite.lol'] });
  void import('@nostr-post/embed/web');
}
