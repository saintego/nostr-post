/** "On this device" in "⋯" menus; <nostr-post-local> itself loads when it's opened */

import { waitingCount } from '@nostr-post/local/browser';
import { DEFAULT_LOCAL_MESSAGES } from '@nostr-post/local/web';
import { registerEventMenuItem } from '@nostr-post/plugins/entities';

registerEventMenuItem({
  id: 'local',
  label: DEFAULT_LOCAL_MESSAGES.heading,
  tagName: 'nostr-post-local',
  load: () => import('@nostr-post/local/web/local'),
  attributes: { 'no-edit': '' },
  count: waitingCount,
});
