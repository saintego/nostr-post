/** Text of <str-markdown-input>, in English; apps replace any of it (`messages`) */

import type { MarkdownToolbarMessages } from '../toolbar';
import type { MarkdownWysiwygMessages } from './wysiwygMessages';

export interface MarkdownInputMessages {
  placeholder: string;
  /** The switch between the formatted editor and the Markdown one */
  visual: string;
  markdown: string;
  /** The field's length, under it */
  length: (characters: number) => string;
  /** The toolbar's names (see `MarkdownToolbarMessages`) */
  toolbar?: Partial<MarkdownToolbarMessages>;
  /** The visual editor's text (see `MarkdownWysiwygMessages`) */
  editor?: Partial<MarkdownWysiwygMessages>;
}

export const DEFAULT_MARKDOWN_INPUT_MESSAGES: MarkdownInputMessages = {
  placeholder: 'Write your content...',
  visual: 'Visual',
  markdown: 'Markdown',
  length: (characters) => `${characters} characters · Markdown`,
};
