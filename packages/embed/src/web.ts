/**
 * @nostr-post/embed/web - "Embed / Share" in posts' "⋯" menu. The generator itself
 * (<nostr-post-embed>) loads when it's opened; a page that places it calls `loadEmbed()`.
 */

import { registerEventMenuItem } from '@nostr-post/plugins/entities';

/** Loads and defines <nostr-post-embed> */
export const loadEmbed = () => import('./web/embedElement');

registerEventMenuItem({
  id: 'embed',
  label: 'Embed / Share',
  tagName: 'nostr-post-embed',
  load: loadEmbed,
});

export { DEFAULT_EMBED_MESSAGES, type EmbedMessages } from './web/embedMessages';
export type { NostrPostEmbed } from './web/embedElement';
