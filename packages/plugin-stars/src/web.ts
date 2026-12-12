/**
 * @stufftr/plugin-stars/web
 *
 * Importing this module:
 * 1. Defines <str-stars-input> and <str-stars-view> custom elements
 * 2. Registers the stars plugin (with tag names) in the shared PluginRegistry
 *
 * Usage:
 *   import '@stufftr/plugin-stars/web';
 *   // Now stars plugin is available in composer/view automatically
 */

import { pluginRegistry } from '@stufftr/plugins/registry';
import { starsPlugin } from './core';

// Import web components (side-effect: defines custom elements)
import './web/input';
import './web/view';

// Register the plugin with its web component tag names
pluginRegistry.register({
  ...starsPlugin,
  inputTagName: 'str-stars-input',
  viewTagName: 'str-stars-view',
});

// Re-export components for direct usage
export { StrStarsInput } from './web/input';
export { StrStarsView } from './web/view';
export { starsPlugin } from './core';
