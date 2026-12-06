/**
 * @nostr-post/plugin-markdown - Core entrypoint
 *
 * Import this for headless usage (validation, serialization, safe HTML of Markdown).
 * Import '@nostr-post/plugin-markdown/web' for Lit web components.
 */
export {
  formatMarkdown,
  MARKDOWN_FORMATS,
  type MarkdownEdit,
  type MarkdownFormat,
  shortcutFormat,
} from './format';
export { type MarkdownMark, type MarkdownRun, markdownRuns } from './marks';
export { markdownPlugin, type MarkdownPluginConfig } from './core';
export { type RenderMarkdownOptions, renderMarkdown } from './render';
