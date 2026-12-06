/**
 * @nostr-post/plugin-markdown/web
 *
 * Importing this module:
 * 1. Defines <np-markdown-input>, <np-markdown-wysiwyg>, <np-markdown-live>, <np-markdown-toolbar>
 *    and <np-markdown-view>
 * 2. Registers the markdown plugin (with tag names) in the shared PluginRegistry
 *
 * Usage:
 *   import '@nostr-post/plugin-markdown/web';
 *   // Now markdown plugin is available in composer/view automatically
 */

import { pluginRegistry } from '@nostr-post/plugins/registry';
import { markdownPlugin } from './core';

// Import web components (side-effect: defines custom elements)
import './web/input';
import './web/live';
import './web/toolbar';
import './web/view';
import './web/wysiwyg';

// Register the plugin with its web component tag names
pluginRegistry.register({
  ...markdownPlugin,
  inputTagName: 'np-markdown-input',
  viewTagName: 'np-markdown-view',
});

// Re-export components for direct usage
export { NpMarkdownInput } from './web/input';
export {
  DEFAULT_MARKDOWN_INPUT_MESSAGES,
  type MarkdownInputMessages,
} from './web/inputMessages';
export { NpMarkdownLive } from './web/live';
export { NpMarkdownToolbar } from './web/toolbar';
export { NpMarkdownView } from './web/view';
export { NpMarkdownWysiwyg } from './web/wysiwyg';
export {
  DEFAULT_MARKDOWN_WYSIWYG_MESSAGES,
  type MarkdownWysiwygMessages,
} from './web/wysiwygMessages';
export { markdownPlugin } from './core';
