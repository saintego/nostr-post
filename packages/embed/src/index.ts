/**
 * @nostr-post/embed - Any nostr-post component as a copy-paste snippet, or as the files of a
 * one-page site with a link preview (deployed by `@nostr-post/nsite`). No UI; that's `/web`.
 */

export {
  EMBED_COMPONENTS,
  type EmbedComponent,
  type EmbeddableEvent,
  embedComponent,
  embedForEvent,
} from './components';
export {
  buildEmbed,
  embedPermissions,
  buildPage,
  DEFAULT_CDN,
  type EmbedOptions,
  type PageFile,
  type PageOptions,
} from './embed';
export { eventPreview } from './eventPreview';
export {
  attributesToOptions,
  type ElementOption,
  type OptionKind,
  optionsManifest,
  optionsToAttributes,
  parseAttributes,
} from './options';
