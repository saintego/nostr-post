/**
 * The formatting toolbar as data, for any UI: each format's icon (`npIcons` of `@nostr-post/ui`),
 * its shortcut and its group, and the English names apps can replace
 */

import type { NpIconName } from '@nostr-post/ui';
import type { MarkdownFormat } from './format';

export interface MarkdownFormatInfo {
  icon: NpIconName;
  /** Shown in its tooltip; `shortcutFormat` reads the keys */
  shortcut?: string;
  /** Toolbars put a separator between groups */
  group: 'inline' | 'heading' | 'block' | 'insert';
}

export const MARKDOWN_FORMAT_INFO: Readonly<Record<MarkdownFormat, MarkdownFormatInfo>> = {
  bold: { icon: 'bold', shortcut: 'Ctrl+B', group: 'inline' },
  italic: { icon: 'italic', shortcut: 'Ctrl+I', group: 'inline' },
  strike: { icon: 'strike', shortcut: 'Ctrl+Shift+X', group: 'inline' },
  code: { icon: 'code', shortcut: 'Ctrl+E', group: 'inline' },
  h1: { icon: 'heading', group: 'heading' },
  h2: { icon: 'heading', group: 'heading' },
  h3: { icon: 'heading', group: 'heading' },
  quote: { icon: 'quote', group: 'block' },
  list: { icon: 'list', group: 'block' },
  numbered: { icon: 'numbered', group: 'block' },
  link: { icon: 'link', shortcut: 'Ctrl+K', group: 'insert' },
  rule: { icon: 'rule', group: 'insert' },
};

export interface MarkdownToolbarMessages {
  toolbar: string;
  formats: Record<MarkdownFormat, string>;
}

export const DEFAULT_MARKDOWN_TOOLBAR_MESSAGES: MarkdownToolbarMessages = {
  toolbar: 'Formatting',
  formats: {
    bold: 'Bold',
    italic: 'Italic',
    strike: 'Strikethrough',
    code: 'Code',
    h1: 'Heading 1',
    h2: 'Heading 2',
    h3: 'Heading 3',
    quote: 'Quote',
    list: 'List',
    numbered: 'Numbered list',
    link: 'Link',
    rule: 'Line',
  },
};

/** A format's name with its shortcut, for a tooltip */
export const formatTitle = (format: MarkdownFormat, names: Record<MarkdownFormat, string>) => {
  const { shortcut } = MARKDOWN_FORMAT_INFO[format];
  return shortcut ? `${names[format]} (${shortcut})` : names[format];
};
