/**
 * @stufftr/embed/web - "Embed / Share" in posts' "⋯" menu. The generator itself
 * (<str-post-embed>) loads when it's opened; a page that places it calls `loadEmbed()`.
 */

import { registerEventMenuItem } from '@stufftr/plugins/entities';

/** Loads and defines <str-post-embed> */
export const loadEmbed = () => import('./web/embedElement');

registerEventMenuItem({
  id: 'embed',
  label: 'Embed / Share',
  tagName: 'str-post-embed',
  load: loadEmbed,
});

export { DEFAULT_EMBED_MESSAGES, type EmbedMessages } from './web/embedMessages';
export type { NostrPostEmbed } from './web/embedElement';
