/**
 * @stufftr/plugin-hashtag/web
 *
 * Importing this module:
 * 1. Defines <str-hashtag-input> and <str-hashtag-view> custom elements
 * 2. Registers the hashtag plugin (with tag names) in the shared PluginRegistry
 *
 * Usage:
 *   import '@stufftr/plugin-hashtag/web';
 *   // Now hashtag plugin is available in composer/view automatically
 */

import { pluginRegistry } from '@stufftr/plugins/registry';
import { hashtagPlugin } from './core';

// Import web components (side-effect: defines custom elements)
import './web/input';
import './web/view';

// Register the plugin with its web component tag names
pluginRegistry.register({
  ...hashtagPlugin,
  inputTagName: 'str-hashtag-input',
  viewTagName: 'str-hashtag-view',
});

// Re-export components for direct usage
export { StrHashtagInput } from './web/input';
export { StrHashtagView } from './web/view';
export { hashtagPlugin } from './core';
