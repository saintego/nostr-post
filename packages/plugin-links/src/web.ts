/**
 * @stufftr/plugin-links/web
 *
 * Importing this module:
 * 1. Defines <str-link>, <str-embed>, <str-links-view> and <str-links-input>
 * 2. Registers the `links` field plugin (with tag names) in the shared PluginRegistry
 * 3. Shows links in note text that have a player (YouTube, Spotify, SoundCloud…) as the player
 *    (`registerLinkView`), e.g. in comments
 */

import { registerLinkView } from '@stufftr/plugins/entities';
import { pluginRegistry } from '@stufftr/plugins/registry';
import { linksPlugin } from './core';
import { viewLink } from './rules';
import { linkRules } from './settings';

import './web/embed';
import './web/link';
import './web/linksField';

pluginRegistry.register({
  ...linksPlugin,
  inputTagName: 'str-links-input',
  viewTagName: 'str-links-view',
});

registerLinkView({
  matches: (url) => viewLink(url, linkRules()).format === 'embed',
  tagName: 'str-embed',
});

export { linksPlugin } from './core';
export { StrEmbed } from './web/embed';
export { StrLink } from './web/link';
export { StrLinksInput, StrLinksView } from './web/linksField';
export { DEFAULT_LINKS_MESSAGES, type LinksMessages } from './web/linksMessages';
